#!/usr/bin/env node
/**
 * Cloudflare R2 Media & Asset Mirroring Tool (TC-025).
 * Structures assets under deterministic content-addressed R2 prefixes:
 *   - audio/stories/<slug>.<sha256>.m4a
 *   - datasets/catalog/plugins-catalog.<sha256>.json
 *   - datasets/search/atlas-index.<sha256>.json
 *   - geo/india-districts.<sha256>.topojson
 * Generates provenance lock entries in `src/data/media-lock.json`
 * and uploads to Cloudflare R2 bucket `kshetraka` when `--upload` is passed.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, "public", "audio", "stories");
const LOCK_PATH = path.join(ROOT, "src", "data", "media-lock.json");

function sha256Short(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 12);
}

function uploadToR2(bucket, key, filePath, contentType) {
  execFileSync(
    "npx",
    [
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
    ],
    { stdio: "inherit" }
  );
}

function main() {
  const args = process.argv.slice(2);
  const doUpload = args.includes("--upload");
  const bucketIdx = args.indexOf("--bucket");
  const bucket = bucketIdx >= 0 && args[bucketIdx + 1] ? args[bucketIdx + 1] : "kshetraka";

  const existing = fs.existsSync(LOCK_PATH)
    ? JSON.parse(fs.readFileSync(LOCK_PATH, "utf8"))
    : { version: "1.0.0", bucket, assets: {}, audio: {}, bundles: {} };

  existing.bucket = bucket;
  existing.audio = existing.audio || {};
  existing.bundles = existing.bundles || {};

  let audioCount = 0;
  if (fs.existsSync(AUDIO_DIR)) {
    for (const file of fs.readdirSync(AUDIO_DIR).filter((f) => f.endsWith(".m4a")).sort()) {
      const abs = path.join(AUDIO_DIR, file);
      const buf = fs.readFileSync(abs);
      const hash = sha256Short(buf);
      const key = `audio/stories/${file.replace(/\.m4a$/, "")}.${hash}.m4a`;
      existing.audio[file] = { key, sha256: hash, bytes: buf.length, contentType: "audio/mp4" };
      audioCount += 1;

      if (doUpload) {
        uploadToR2(bucket, key, abs, "audio/mp4");
      }
    }
  }

  const staticBundles = [
    {
      name: "plugins-catalog.json",
      abs: path.join(ROOT, "public", "data", "plugins-catalog.json"),
      prefix: "datasets/catalog",
      contentType: "application/json"
    },
    {
      name: "atlas-index.json",
      abs: path.join(ROOT, "public", "data", "atlas-index.json"),
      prefix: "datasets/search",
      contentType: "application/json"
    },
    {
      name: "india-districts.topojson",
      abs: path.join(ROOT, "public", "geo", "india-districts.topojson"),
      prefix: "geo",
      contentType: "application/json"
    }
  ];

  let bundleCount = 0;
  for (const item of staticBundles) {
    if (!fs.existsSync(item.abs)) continue;
    const buf = fs.readFileSync(item.abs);
    const hash = sha256Short(buf);
    const ext = path.extname(item.name);
    const base = path.basename(item.name, ext);
    const key = `${item.prefix}/${base}.${hash}${ext}`;
    existing.bundles[item.name] = { key, sha256: hash, bytes: buf.length, contentType: item.contentType };
    bundleCount += 1;

    if (doUpload) {
      uploadToR2(bucket, key, item.abs, item.contentType);
    }
  }

  fs.writeFileSync(LOCK_PATH, JSON.stringify(existing, null, 2) + "\n");
  console.log(
    `mirror-media-r2: indexed ${audioCount} audio clips + ${bundleCount} static bundles + ${Object.keys(existing.assets).length} locked media assets (upload=${doUpload}, bucket=${bucket})`
  );
}

main();
