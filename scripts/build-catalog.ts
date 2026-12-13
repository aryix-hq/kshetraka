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

  catalog.plugins.sort((a, b) => {
    if (a.temporalMode !== b.temporalMode) {
      return a.temporalMode === "evergreen" ? -1 : 1;
    }
    if (a.temporalMode === "time-series" && b.temporalMode === "time-series") {
      return (a.year ?? 0) - (b.year ?? 0);
    }
    return a.name.localeCompare(b.name);
  });

  fs.writeFileSync(path.join(outDir, "plugins-catalog.json"), JSON.stringify(catalog));

  // Emit slim atlas-index.json + per-domain manifest shards for 100+ dataset scaling
  const manifestsDir = path.join(outDir, "manifests");
  fs.mkdirSync(manifestsDir, { recursive: true });
  const byDomain: Record<string, typeof catalog.plugins> = {};
  for (const p of catalog.plugins) {
    (byDomain[p.domain] ??= []).push(p);
  }
  for (const [domain, list] of Object.entries(byDomain)) {
    fs.writeFileSync(path.join(manifestsDir, `${domain}.json`), JSON.stringify({ domain, plugins: list }));
  }

  const slimIndex = {
    version: catalog.version,
    generatedAt: catalog.generatedAt,
    plugins: catalog.plugins.map((p) => ({
      id: p.id,
      domain: p.domain,
      temporalMode: p.temporalMode,
      name: p.name,
      description: p.description,
      year: p.year,
      snapshotDate: p.snapshotDate,
      keywords: p.keywords,
      recordCount: p.recordCount,
      dataUrl: p.dataUrl
    }))
  };
  fs.writeFileSync(path.join(outDir, "atlas-index.json"), JSON.stringify(slimIndex));

  console.log(`build:catalog wrote ${catalog.plugins.length} plugins to public/data/plugins-catalog.json + atlas-index.json`);
}

main();
