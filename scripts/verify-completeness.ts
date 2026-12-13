import path from "node:path";
import { findPluginDirs, readJson, ROOT } from "./shared";
import type { PluginManifest } from "../src/types/plugin";

function main() {
  const audioManifest = readJson<Record<string, string>>(path.join(ROOT, "src", "data", "audioManifest.json"));
  const rows: Array<{ id: string; domain: string; stateDefaults: number; records: number; audioClips: number }> = [];

  for (const dir of findPluginDirs()) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    const data = readJson<Record<string, unknown>>(path.join(dir, "data.json"));
    const stateDefaults = Object.keys((data.stateDefaults ?? {}) as Record<string, unknown>).length;
    const records = Object.keys((data.records ?? {}) as Record<string, unknown>).length;
    const audioClips = Object.keys(audioManifest).filter(
      (k) => k === manifest.id || k.startsWith("stop-")
    ).length;

    rows.push({ id: manifest.id, domain: manifest.domain, stateDefaults, records, audioClips });

    if (data.coverageMode === "complete" && stateDefaults < 36) {
      throw new Error(`Plugin ${manifest.id} claims coverageMode=complete but only has ${stateDefaults}/36 stateDefaults`);
    }
  }

  console.log(`verify:completeness passed (${rows.length} plugins, ${Object.keys(audioManifest).length} pre-generated audio clips)`);
  for (const r of rows) {
    if (r.domain !== "polities" || r.id === "polities-1947" || r.id === "polities-1956" || r.id === "polities-2026") {
      console.log(`  - ${r.id.padEnd(16)} states=${String(r.stateDefaults).padStart(2)}  records=${String(r.records).padStart(2)}`);
    }
  }
}

main();
