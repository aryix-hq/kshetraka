import fs from "node:fs";
import path from "node:path";
import type { PluginManifest, PluginsCatalogFile } from "../src/types/plugin";
import { findPluginDirs, readJson, ROOT } from "./shared";

function main() {
  const outDir = path.join(ROOT, "public", "data");
  const pluginsOutDir = path.join(outDir, "plugins");
  fs.mkdirSync(pluginsOutDir, { recursive: true });

  const catalog: PluginsCatalogFile = {
    version: "1.0.0",
    generatedAt: new Date().toISOString(),
    plugins: []
  };

  for (const dir of findPluginDirs()) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    const data = readJson<Record<string, unknown>>(path.join(dir, "data.json"));
    const records = (data.records ?? {}) as Record<string, unknown>;

    const targetPath = path.join(pluginsOutDir, `${manifest.id}.json`);
    fs.writeFileSync(targetPath, JSON.stringify(data));

    catalog.plugins.push({
      ...manifest,
      dataUrl: `/data/plugins/${manifest.id}.json`,
      recordCount: Object.keys(records).length
    });
  }

  fs.writeFileSync(path.join(outDir, "plugins-catalog.json"), JSON.stringify(catalog));
  console.log(`build:catalog wrote ${catalog.plugins.length} plugins to public/data/plugins-catalog.json`);
}

main();
