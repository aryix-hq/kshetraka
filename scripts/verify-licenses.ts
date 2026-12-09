import path from "node:path";
import { findPluginDirs, isStrictHttpsUrl, MEDIA_LOCK_PATH, readJson, ROOT, walkFiles } from "./shared";
import type { CulturalDataset, LicenseMetadata, MediaAsset, PluginManifest, StoryInfographic } from "../src/types/plugin";

const ALLOWED_CODES = new Set(["CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0", "GODL-India"]);
const FORBIDDEN_MEDIA_EXTS = [".svg", ".svgz", ".html", ".htm", ".js", ".mjs", ".xml"];

function assertLicense(lic: LicenseMetadata, context: string) {
  if (!ALLOWED_CODES.has(lic.licenseCode)) {
    throw new Error(`Forbidden license ${lic.licenseCode} in ${context}`);
  }
  if (lic.licenseCode === "CC-BY-SA-4.0" && !lic.shareAlikeRequired) {
    throw new Error(`CC-BY-SA-4.0 must set shareAlikeRequired=true in ${context}`);
  }
  if (lic.licenseCode !== "CC-BY-SA-4.0" && lic.shareAlikeRequired) {
    throw new Error(`Non-ShareAlike license ${lic.licenseCode} must set shareAlikeRequired=false in ${context}`);
  }
}

function assertSafeMediaAsset(asset: MediaAsset, context: string) {
  const lower = asset.url.toLowerCase();
  if (FORBIDDEN_MEDIA_EXTS.some((ext) => lower.endsWith(ext))) {
    throw new Error(`Forbidden media extension (SVG/HTML/JS blocked) in ${context}: ${asset.url}`);
  }
  if (!asset.url.startsWith("/data/media/") && !isStrictHttpsUrl(asset.url)) {
    throw new Error(`Media URL must be mirrored (/data/media/... or https://media.<domain>) in ${context}`);
  }
  if (!isStrictHttpsUrl(asset.sourceUrl)) {
    throw new Error(`Media sourceUrl must be a valid https:// provenance link in ${context}`);
  }
  if (!asset.creator.trim() || !asset.caption.trim()) {
    throw new Error(`MediaAsset missing TASL creator/caption in ${context}`);
  }
  assertLicense(asset.license, context);
}

function main() {
  const mediaLock = readJson<{ assets: Record<string, MediaAsset> }>(MEDIA_LOCK_PATH);
  for (const [id, asset] of Object.entries(mediaLock.assets)) {
    assertSafeMediaAsset(asset, `media-lock:${id}`);
  }

  let recordMediaCount = 0;
  const pluginDirs = findPluginDirs();
  for (const dir of pluginDirs) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    assertLicense(manifest.licenseMetadata, `plugin:${manifest.id}`);

    const data = readJson<CulturalDataset | Record<string, unknown>>(path.join(dir, "data.json"));
    if ("records" in data && data.records && typeof data.records === "object") {
      for (const [regionId, rec] of Object.entries(data.records as Record<string, { media?: MediaAsset[] }>)) {
        if (rec && !Array.isArray(rec) && Array.isArray(rec.media)) {
          for (const asset of rec.media) {
            recordMediaCount++;
            assertSafeMediaAsset(asset, `plugin:${manifest.id}:${regionId}`);
          }
        }
      }
    }
  }

  const storiesDir = path.join(ROOT, "src", "data", "stories");
  for (const file of walkFiles(storiesDir).filter((f) => f.endsWith(".json"))) {
    const story = readJson<StoryInfographic>(file);
    assertLicense(story.licenseMetadata, `story:${story.storyId}`);
  }

  console.log(
    `verify:licenses passed (${pluginDirs.length} plugins, ${Object.keys(mediaLock.assets).length} locked media, ${recordMediaCount} record media)`
  );
}

main();
