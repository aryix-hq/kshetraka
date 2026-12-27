#!/usr/bin/env node
/**
 * Zero-secret-on-disk Cloudflare R2 S3-compatible audio uploader (AWS SigV4 via Node crypto).
 * Accepts R2 Access Key ID + Secret Access Key interactively at runtime (never saved to disk).
 *
 * Usage:
 *   node scripts/upload-r2-audio.mjs --dry-run          # Verify 2,528 SHA-256 digests (no creds needed)
 *   node scripts/upload-r2-audio.mjs                    # Prompt at runtime & upload to R2
 *   node scripts/upload-r2-audio.mjs --concurrency 16   # Optional parallelism (default: 12)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, "public", "audio", "stories");
const MANIFEST_PATH = path.join(ROOT, "public", "data", "media-manifest.json");
const REGION = "auto";
const SERVICE = "s3";

function sha256Hex(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmac(key, data) {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function signV4Headers({ method, host, canonicalUri, payloadHash, accessKeyId, secretAccessKey, contentType, cacheControl }) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const headers = {
    host,
    "cache-control": cacheControl,
    "content-type": contentType,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate
  };
  const signedKeys = Object.keys(headers).sort();
  const canonicalHeaders = signedKeys.map((k) => `${k}:${headers[k]}\n`).join("");
  const signedHeaders = signedKeys.join(";");

  const canonicalRequest = [method, canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, sha256Hex(canonicalRequest)].join("\n");

  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, REGION);
  const kService = hmac(kRegion, SERVICE);
  const kSigning = hmac(kService, "aws4_request");
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  return {
    "Cache-Control": cacheControl,
    "Content-Type": contentType,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  };
}

function promptText(label) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(label, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptHidden(label) {
  return new Promise((resolve) => {
    process.stdout.write(label);
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (ch) => {
      if (ch === "\n" || ch === "\r" || ch === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value.trim());
      } else if (ch === "\u0003") {
        process.stdout.write("\n");
        process.exit(130);
      } else if (ch === "\u007f" || ch === "\b") {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function putObject({ accountId, bucket, key, filePath, accessKeyId, secretAccessKey }) {
  const body = fs.readFileSync(filePath);
  const payloadHash = sha256Hex(body);
  const host = `${accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeURIComponent(bucket)}/${key.split("/").map(encodeURIComponent).join("/")}`;
  const headers = signV4Headers({
    method: "PUT",
    host,
    canonicalUri,
    payloadHash,
    accessKeyId,
    secretAccessKey,
    contentType: "audio/mp4",
    cacheControl: "public, max-age=31536000, immutable"
  });
  const res = await fetch(`https://${host}${canonicalUri}`, { method: "PUT", headers, body });
  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} on ${key}: ${errBody.slice(0, 240)}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const concIdx = args.indexOf("--concurrency");
  const concurrency = concIdx >= 0 ? Math.max(1, Math.min(32, Number(args[concIdx + 1]) || 12)) : 12;

  console.log("1/3 Verifying local audio files against media-manifest.json...");
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const files = [];
  let bad = 0;
  let missing = 0;
  for (const e of manifest.localAudio || []) {
    const name = path.basename(e.path);
    const full = path.join(AUDIO_DIR, name);
    if (!fs.existsSync(full)) {
      missing++;
      continue;
    }
    const hash = sha256Hex(fs.readFileSync(full));
    if (hash !== e.sha256) {
      bad++;
      continue;
    }
    files.push({ key: `audio/stories/${name}`, filePath: full });
  }
  if (missing > 0 || bad > 0) {
    console.error(`Manifest check failed: ok=${files.length}, missing=${missing}, bad=${bad}`);
    process.exit(1);
  }
  console.log(`    OK: ${files.length} verified .m4a clips ready for R2 key prefix: audio/stories/`);

  if (dryRun) {
    console.log("Dry run complete. No credentials requested and nothing uploaded.");
    return;
  }

  console.log("\n2/3 Enter Cloudflare R2 S3 credentials (in memory only, never saved):");
  const accountId = (await promptText("    Cloudflare Account ID: ")).replace(/\s+/g, "");
  const bucketInput = await promptText("    R2 Bucket Name [kshetraka]: ");
  const bucket = bucketInput || "kshetraka";
  const accessKeyId = (await promptText("    R2 Access Key ID: ")).replace(/\s+/g, "");
  const secretAccessKey = (await promptHidden("    R2 Secret Access Key (hidden): ")).replace(/\s+/g, "");

  if (!accountId || !accessKeyId || !secretAccessKey) {
    console.error("Error: Account ID, Access Key ID, and Secret Access Key are all required.");
    process.exit(1);
  }

  console.log(`\n3/3 Pre-flight check with ${files[0].key}...`);
  await putObject({ accountId, bucket, ...files[0], accessKeyId, secretAccessKey });
  console.log(`  + ${files[0].key} (pre-flight OK)`);

  const rest = files.slice(1);
  let idx = 0;
  let done = 1;
  let failed = 0;
  const startMs = Date.now();

  async function worker() {
    while (idx < rest.length) {
      const i = idx++;
      const item = rest[i];
      try {
        await putObject({ accountId, bucket, ...item, accessKeyId, secretAccessKey });
        done++;
        if (done % 100 === 0 || done === files.length) {
          const secs = ((Date.now() - startMs) / 1000).toFixed(1);
          console.log(`  uploaded ${done}/${files.length} (${secs}s)`);
        }
      } catch (err) {
        failed++;
        console.error(`  FAIL ${item.key}: ${err.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, rest.length)) }, worker));

  console.log(`\nFinished: ${done} uploaded, ${failed} failed in ${((Date.now() - startMs) / 1000).toFixed(1)}s.`);
  if (failed > 0) process.exit(1);
  console.log("\nNext steps:");
  console.log(`  1. Enable public custom domain or r2.dev URL on bucket '${bucket}' (e.g. https://media.kshetraka.in).`);
  console.log("  2. Set VITE_MEDIA_BASE_URL=https://media.kshetraka.in in Cloudflare Workers build settings.");
  console.log("  3. Verify Range support:");
  console.log("       curl -I -H 'Range: bytes=0-1023' https://media.kshetraka.in/audio/stories/polities-1947.m4a");
}

main().catch((err) => {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
});
