import fs from "node:fs";
import path from "node:path";
import type {
  CulturalDataset,
  PluginManifest,
  RegionsIndexFile,
  SearchIndexEntry,
  TemporalDataset
} from "../src/types/plugin";
import { findPluginDirs, readJson, ROOT } from "./shared";

function foldDiacritics(input: string): string {
  return input.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function main() {
  const indexPath = path.join(ROOT, "public", "geo", "regions-index.json");
  const regionsIndex = readJson<RegionsIndexFile>(indexPath);
  const coreEntries: SearchIndexEntry[] = [];

  for (const r of Object.values(regionsIndex.regions)) {
    coreEntries.push({
      id: `reg:${r.regionId}`,
      kind: "region",
      title: r.name,
      subtitle: `${r.stateName} · ${r.regionId}`,
      keywords: [foldDiacritics(r.name), foldDiacritics(r.stateName), ...r.aliases.map(foldDiacritics)],
      targetRegionId: r.regionId
    });
  }

  const domainShards: Record<string, SearchIndexEntry[]> = {};

  for (const dir of findPluginDirs()) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    const data = readJson<TemporalDataset | CulturalDataset>(path.join(dir, "data.json"));

    coreEntries.push({
      id: `plg:${manifest.id}`,
      kind: manifest.temporalMode === "time-series" ? "year" : "theme-record",
      title: manifest.name,
      subtitle: manifest.temporalMode === "time-series" ? `Time-Series (${manifest.year})` : "Evergreen Layer",
      keywords: [
        foldDiacritics(manifest.name),
        foldDiacritics(manifest.domain),
        ...(manifest.keywords ?? []).map(foldDiacritics)
      ],
      targetPluginId: manifest.id,
      targetYear: manifest.year
    });

    const shard = (domainShards[manifest.domain] ??= []);

    if ("polities" in data) {
      for (const p of Object.values(data.polities)) {
        shard.push({
          id: `pol:${manifest.id}:${p.polityId}`,
          kind: "polity",
          title: p.name,
          subtitle: `${p.category} · ${manifest.name}`,
          keywords: [foldDiacritics(p.name), foldDiacritics(p.category)],
          targetPluginId: manifest.id,
          targetYear: manifest.year
        });
      }
    } else {
      for (const [regionId, rec] of Object.entries(data.records)) {
        const reg = regionsIndex.regions[regionId];
        shard.push({
          id: `thm:${manifest.id}:${regionId}`,
          kind: "theme-record",
          title: `${reg?.name ?? regionId} — ${manifest.name}`,
          subtitle: rec.summary.slice(0, 72),
          keywords: [...rec.tags.map(foldDiacritics), ...(rec.keywords ?? []).map(foldDiacritics)],
          targetRegionId: regionId,
          targetPluginId: manifest.id
        });
      }
    }
  }

  const outDir = path.join(ROOT, "public", "data");
  const searchShardsDir = path.join(outDir, "search");
  fs.mkdirSync(searchShardsDir, { recursive: true });
  for (const [domain, list] of Object.entries(domainShards)) {
    fs.writeFileSync(path.join(searchShardsDir, `${domain}.json`), JSON.stringify(list));
  }
  fs.writeFileSync(path.join(outDir, "search-core.json"), JSON.stringify(coreEntries));
  console.log(
    `build:search wrote ${coreEntries.length} core entries (${(
      fs.statSync(path.join(outDir, "search-core.json")).size / 1024
    ).toFixed(1)} KB raw) + ${Object.keys(domainShards).length} domain shards`
  );
}

main();
