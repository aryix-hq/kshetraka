import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { findPluginDirs, readJson, ROOT } from "./shared";
import type { CulturalDataset, MediaAsset, PluginManifest } from "../src/types/plugin";

interface LocalMediaEntry {
  path: string;
  sha256: string;
  bytes: number;
  mime: string;
}

interface ExternalMediaEntry {
  pluginId: string;
  regionId: string;
  url: string;
  sourceUrl: string;
  licenseCode: string;
  creator: string;
  status: "external-unmirrored";
}

function detectMime(buf: Buffer, filePath: string): string {
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") {
    return "audio/mp4";
  }
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".m4a") return "audio/mp4";
  if (ext === ".webm") return "audio/webm";
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  return "application/octet-stream";
}

function main() {
  const audioDir = path.join(ROOT, "public", "audio", "stories");
  const audioEntries: LocalMediaEntry[] = [];
  if (fs.existsSync(audioDir)) {
    const files = fs.readdirSync(audioDir).filter((f) => f.endsWith(".m4a")).sort();
    for (const file of files) {
      const fullPath = path.join(audioDir, file);
      const buf = fs.readFileSync(fullPath);
      const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
      const mime = detectMime(buf, fullPath);
      if (mime !== "audio/mp4") {
        throw new Error(`Unexpected MIME "${mime}" for audio file ${file}`);
      }
      audioEntries.push({
        path: `/audio/stories/${file}`,
        sha256,
        bytes: buf.byteLength,
        mime
      });
    }
  }

  const externalImages: ExternalMediaEntry[] = [];
  for (const dir of findPluginDirs()) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    const data = readJson<CulturalDataset | Record<string, unknown>>(path.join(dir, "data.json"));
    if ("records" in data && data.records && typeof data.records === "object") {
      for (const [regionId, rec] of Object.entries(data.records as Record<string, { media?: MediaAsset[] }>)) {
        if (rec && !Array.isArray(rec) && Array.isArray(rec.media)) {
          for (const asset of rec.media) {
            externalImages.push({
              pluginId: manifest.id,
              regionId,
              url: asset.url,
              sourceUrl: asset.sourceUrl,
              licenseCode: asset.license.licenseCode,
              creator: asset.creator,
              status: "external-unmirrored"
            });
          }
        }
      }
    }
  }

  externalImages.sort((a, b) =>
    `${a.pluginId}:${a.regionId}:${a.url}`.localeCompare(`${b.pluginId}:${b.regionId}:${b.url}`)
  );

  const outPath = path.join(ROOT, "public", "data", "media-manifest.json");
  const manifest = {
    version: "1.0.0",
    audioCount: audioEntries.length,
    externalImageCount: externalImages.length,
    localAudio: audioEntries,
    externalImages
  };
  fs.writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(
    `build:media-manifest wrote ${audioEntries.length} SHA-256 audio entries + ${externalImages.length} external image entries`
  );
}

main();
