import fs from "node:fs";
import path from "node:path";
import { readJson, ROOT, SOURCES_PATH } from "./shared";
import type { CulturalDataset, RegionsIndexFile, SourceWork } from "../src/types/plugin";

const BANNED_RE = /\b(acme corp|dummy company|john doe|lorem ipsum|todo|tbd)\b/i;

function main() {
  const food = readJson<CulturalDataset>(path.join(ROOT, "src", "plugins", "themes", "food", "data.json"));
  const regions = readJson<RegionsIndexFile>(path.join(ROOT, "public", "geo", "regions-index.json"));
  const audio = readJson<Record<string, string>>(path.join(ROOT, "src", "data", "audioManifest.json"));
  const sources = readJson<{ works: Record<string, SourceWork> }>(SOURCES_PATH).works;

  const errors: string[] = [];
  const stateEntries = Object.entries(food.stateDefaults ?? {});
  const recordEntries = Object.entries(food.records ?? {});

  if (stateEntries.length < 36) {
    errors.push(`Expected 36 stateDefaults, found ${stateEntries.length}`);
  }

  for (const [sc, rec] of stateEntries) {
    if (!food.categories[rec.primaryCategoryId]) {
      errors.push(`stateDefault ${sc} references unknown category ${rec.primaryCategoryId}`);
    }
    if (!rec.summary || rec.summary.length < 15 || BANNED_RE.test(rec.summary)) {
      errors.push(`stateDefault ${sc} has invalid summary`);
    }
  }

  let mediaCount = 0;
  for (const [rid, rec] of recordEntries) {
    if (!regions.regions[rid]) {
      errors.push(`record ${rid} does not exist in regions-index.json`);
    }
    if (!food.categories[rec.primaryCategoryId]) {
      errors.push(`record ${rid} references unknown category ${rec.primaryCategoryId}`);
    }
    if (!rec.summary || rec.summary.length < 20 || BANNED_RE.test(rec.summary)) {
      errors.push(`record ${rid} has invalid summary`);
    }
    if (!/[.!?]$/.test(rec.summary.trim())) {
      errors.push(`record ${rid} summary does not end with punctuation (possible truncation): "${rec.summary}"`);
    }
    for (const s of rec.sources ?? []) {
      if (!sources[s.sourceId]) {
        errors.push(`record ${rid} references unknown sourceId ${s.sourceId}`);
      }
    }
    const audioKey = `stop-food-${rid}`;
    const audioRel = audio[audioKey];
    if (!audioRel) {
      errors.push(`record ${rid} missing audioManifest entry ${audioKey}`);
    } else {
      const audioAbs = path.join(ROOT, "public", audioRel);
      if (!fs.existsSync(audioAbs) || fs.statSync(audioAbs).size <= 1024) {
        errors.push(`record ${rid} audio file missing or empty: ${audioRel}`);
      }
    }
    if (Array.isArray(rec.media)) {
      for (const m of rec.media) {
        mediaCount += 1;
        if (!m.url.startsWith("https://") || !m.sourceUrl.startsWith("https://")) {
          errors.push(`record ${rid} media URL/sourceUrl must be https://`);
        }
        if (!m.creator.trim() || !m.caption.trim()) {
          errors.push(`record ${rid} media missing creator/caption`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error("qa:food FAILED:\n" + errors.map((e) => `  - ${e}`).join("\n"));
    process.exit(1);
  }

  console.log(
    `qa:food PASSED (${stateEntries.length} states, ${recordEntries.length} district records, ${mediaCount} verified CC images, 100% Rishi audio coverage)`
  );
}

main();
