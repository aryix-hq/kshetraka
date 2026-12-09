import path from "node:path";
import { findPluginDirs, MEDIA_LOCK_PATH, readJson } from "./shared";
import type { LicenseMetadata, PluginManifest } from "../src/types/plugin";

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

function main() {
  const mediaLock = readJson<{ assets: Record<string, { url: string; license: LicenseMetadata }> }>(MEDIA_LOCK_PATH);
  for (const [id, asset] of Object.entries(mediaLock.assets)) {
    const lower = asset.url.toLowerCase();
    if (FORBIDDEN_MEDIA_EXTS.some((ext) => lower.endsWith(ext))) {
      throw new Error(`Forbidden media extension in media-lock.json: ${id}`);
    }
    assertLicense(asset.license, `media-lock:${id}`);
  }

  const pluginDirs = findPluginDirs();
  for (const dir of pluginDirs) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    assertLicense(manifest.licenseMetadata, `plugin:${manifest.id}`);
  }
  console.log(`verify:licenses passed (${pluginDirs.length} plugins, ${Object.keys(mediaLock.assets).length} media assets)`);
}

main();
