#!/usr/bin/env node
/**
 * Cloudflare R2 Media & Asset Mirroring Tool (TC-025).
 * Uploads content-addressed Kokoro-82M audio clips and data bundles to R2 bucket `kshetraka`
 * in 6-way parallel batches, skipping files whose SHA-256 hash is already locked unless `--force` is passed.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, "public", "audio", "stories");
const LOCK_PATH = path.join(ROOT, "src", "data", "media-lock.json");

function sha256Short(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 12);
}

async function uploadToR2(bucket, key, filePath, contentType) {
  await execFileAsync("npx", [
    "-y",
    "wrangler",
    "r2",
    "object",
    "put",
    `${bucket}/${key}`,
    "--file",
    filePath,
    "--content-type",
    contentType,
    "--cache-control",
    "public, max-age=31536000, immutable",
    "--remote"
  ]);
}

async function runPool(tasks, concurrency = 6) {
  let idx = 0;
  let done = 0;
  const total = tasks.length;
  async function worker() {
    while (idx < total) {
      const i = idx++;
      await tasks[i]();
      done++;
      if (done % 25 === 0 || done === total) {
        console.log(`  uploaded ${done}/${total} objects to R2...`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, total)) }, worker));
}

async function main() {
  const args = process.argv.slice(2);
  const doUpload = args.includes("--upload");
  const force = args.includes("--force");
  const bucketIdx = args.indexOf("--bucket");
  const bucket = bucketIdx >= 0 && args[bucketIdx + 1] ? args[bucketIdx + 1] : "kshetraka";

  const existing = fs.existsSync(LOCK_PATH)
    ? JSON.parse(fs.readFileSync(LOCK_PATH, "utf8"))
    : { version: "1.0.0", bucket, assets: {}, audio: {}, bundles: {} };

  existing.bucket = bucket;
  existing.audio = existing.audio || {};
  existing.bundles = existing.bundles || {};

  const uploadTasks = [];
  let audioCount = 0;

  if (fs.existsSync(AUDIO_DIR)) {
    for (const file of fs.readdirSync(AUDIO_DIR).filter((f) => f.endsWith(".m4a")).sort()) {
      const abs = path.join(AUDIO_DIR, file);
      const buf = fs.readFileSync(abs);
      const hash = sha256Short(buf);
      const key = `audio/stories/${file.replace(/\.m4a$/, "")}.${hash}.m4a`;
      const prev = existing.audio[file];
      const changed = force || !prev || prev.sha256 !== hash;
      existing.audio[file] = { key, sha256: hash, bytes: buf.length, contentType: "audio/mp4" };
      audioCount += 1;

      if (doUpload && changed) {
        uploadTasks.push(() => uploadToR2(bucket, key, abs, "audio/mp4"));
      }
    }
  }

  const staticBundles = [
    { name: "plugins-catalog.json", abs: path.join(ROOT, "public", "data", "plugins-catalog.json"), prefix: "datasets/catalog", contentType: "application/json" },
    { name: "atlas-index.json", abs: path.join(ROOT, "public", "data", "atlas-index.json"), prefix: "datasets/search", contentType: "application/json" }
  ];

  let bundleCount = 0;
  for (const item of staticBundles) {
    if (!fs.existsSync(item.abs)) continue;
    const buf = fs.readFileSync(item.abs);
    const hash = sha256Short(buf);
    const ext = path.extname(item.name);
    const base = path.basename(item.name, ext);
    const key = `${item.prefix}/${base}.${hash}${ext}`;
    const prev = existing.bundles[item.name];
    const changed = force || !prev || prev.sha256 !== hash;
    existing.bundles[item.name] = { key, sha256: hash, bytes: buf.length, contentType: item.contentType };
    bundleCount += 1;

    if (doUpload && changed) {
      uploadTasks.push(() => uploadToR2(bucket, key, item.abs, item.contentType));
    }
  }

  if (doUpload && uploadTasks.length > 0) {
    console.log(`mirror-media-r2: uploading ${uploadTasks.length} changed/new objects to R2 bucket "${bucket}"...`);
    await runPool(uploadTasks, 6);
  }

  fs.writeFileSync(LOCK_PATH, JSON.stringify(existing, null, 2) + "\n");
  console.log(
    `mirror-media-r2: indexed ${audioCount} audio clips + ${bundleCount} static bundles (uploaded=${uploadTasks.length}, bucket=${bucket})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
