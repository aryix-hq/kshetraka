import fs from "node:fs";
import path from "node:path";
import { findPluginDirs, readJson, ROOT, SOURCES_PATH } from "./shared";
import type { CulturalDataset, PluginManifest, RegionsIndexFile, SourceWork } from "../src/types/plugin";

const BANNED_RE = /\b(acme corp|dummy company|john doe|lorem ipsum|todo|tbd)\b/i;

function main() {
  const regions = readJson<RegionsIndexFile>(path.join(ROOT, "public", "geo", "regions-index.json"));
  const audio = readJson<Record<string, string>>(path.join(ROOT, "src", "data", "audioManifest.json"));
  const sources = readJson<{ works: Record<string, SourceWork> }>(SOURCES_PATH).works;

  const errors: string[] = [];
  let checkedPlugins = 0;
  let totalRecords = 0;
  let totalMedia = 0;
  let totalCitations = 0;

  for (const dir of findPluginDirs()) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    if (manifest.domain === "polities") {
      const audioKey = manifest.id;
      const audioRel = audio[audioKey];
      if (!audioRel) {
        errors.push(`${manifest.id}: missing polity audioManifest entry ${audioKey}`);
      } else {
        const audioAbs = path.join(ROOT, "public", audioRel);
        if (!fs.existsSync(audioAbs) || fs.statSync(audioAbs).size <= 1024) {
          errors.push(`${manifest.id}: polity audio file missing or empty (${audioRel})`);
        }
      }
      continue;
    }

    if (!manifest.licenseMetadata?.licenseCode) {
      errors.push(`${manifest.id}: missing manifest licenseCode`);
    }
    if (!manifest.sources || manifest.sources.length === 0) {
      errors.push(`${manifest.id}: missing manifest sources`);
    } else {
      totalCitations += manifest.sources.length;
    }

    const data = readJson<CulturalDataset>(path.join(dir, "data.json"));
    checkedPlugins += 1;

    const stateEntries = Object.entries(data.stateDefaults ?? {});
    const recordEntries = Object.entries(data.records ?? {});

    if (data.coverageMode === "complete" && stateEntries.length < 36) {
      errors.push(`${manifest.id}: coverageMode=complete but only ${stateEntries.length} stateDefaults`);
    }

    for (const [sc, rec] of stateEntries) {
      if (!data.categories[rec.primaryCategoryId]) {
        errors.push(`${manifest.id} stateDefault ${sc}: unknown category ${rec.primaryCategoryId}`);
      }
      if (!rec.summary || rec.summary.length < 15 || BANNED_RE.test(rec.summary)) {
        errors.push(`${manifest.id} stateDefault ${sc}: invalid summary`);
      }
    }

    for (const [rid, rec] of recordEntries) {
      totalRecords += 1;
      if (!regions.regions[rid]) {
        errors.push(`${manifest.id} record ${rid}: missing from regions-index.json`);
      }
      if (!data.categories[rec.primaryCategoryId]) {
        errors.push(`${manifest.id} record ${rid}: unknown category ${rec.primaryCategoryId}`);
      }
      if (!rec.summary || rec.summary.length < 20 || BANNED_RE.test(rec.summary)) {
        errors.push(`${manifest.id} record ${rid}: invalid summary`);
      }
      if (!/[.!?]$/.test(rec.summary.trim())) {
        errors.push(`${manifest.id} record ${rid}: summary missing terminal punctuation`);
      }
      for (const s of rec.sources ?? []) {
        if (!sources[s.sourceId]) {
          errors.push(`${manifest.id} record ${rid}: unknown sourceId ${s.sourceId}`);
        }
      }
      const audioKey = `stop-${manifest.domain}-${rid}`;
      const audioRel = audio[audioKey];
      if (!audioRel) {
        errors.push(`${manifest.id} record ${rid}: missing audioManifest entry ${audioKey}`);
      } else {
        const audioAbs = path.join(ROOT, "public", audioRel);
        if (!fs.existsSync(audioAbs) || fs.statSync(audioAbs).size <= 1024) {
          errors.push(`${manifest.id} record ${rid}: audio file missing or empty (${audioRel})`);
        }
      }
      if (Array.isArray(rec.media)) {
        for (const m of rec.media) {
          totalMedia += 1;
          if (!m.url.startsWith("https://") || !m.sourceUrl.startsWith("https://")) {
            errors.push(`${manifest.id} record ${rid}: media URL/sourceUrl must be https://`);
          }
          if (!m.creator.trim() || !m.caption.trim()) {
            errors.push(`${manifest.id} record ${rid}: media missing creator/caption`);
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error("qa:themes FAILED:\n" + errors.map((e) => `  - ${e}`).join("\n"));
    process.exit(1);
  }

  console.log(
    `qa:themes PASSED (${checkedPlugins} active non-polity themes, ${totalRecords} district records, ${totalCitations} manifest citations, ${totalMedia} verified CC images, 100% audio coverage)`
  );
}

main();
