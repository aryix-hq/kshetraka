import path from "node:path";
import { findPluginDirs, isStrictHttpsUrl, readJson, SOURCES_PATH } from "./shared";
import type { PluginManifest, SourceCitation, SourceWork } from "../src/types/plugin";

function validateCitations(citations: SourceCitation[] | undefined, works: Record<string, SourceWork>, ctx: string) {
  if (!citations || citations.length === 0) {
    throw new Error(`Missing required citations in ${ctx}`);
  }
  for (const c of citations) {
    if (!Object.hasOwn(works, c.sourceId)) {
      throw new Error(`Unknown sourceId "${c.sourceId}" in ${ctx}`);
    }
    if (c.url && !isStrictHttpsUrl(c.url)) {
      throw new Error(`Invalid citation URL "${c.url}" in ${ctx}`);
    }
  }
}

function main() {
  const registry = readJson<{ works: Record<string, SourceWork> }>(SOURCES_PATH);
  for (const [id, work] of Object.entries(registry.works)) {
    if (work.url && !isStrictHttpsUrl(work.url)) {
      throw new Error(`Invalid source work URL in sources.json (${id}): ${work.url}`);
    }
  }

  const pluginDirs = findPluginDirs();
  let totalRecords = 0;
  let totalStateDefaults = 0;
  for (const dir of pluginDirs) {
    const manifest = readJson<PluginManifest>(path.join(dir, "manifest.json"));
    validateCitations(manifest.sources, registry.works, `plugin:${manifest.id}`);

    const data = readJson<{
      records?: Record<string, { sources?: SourceCitation[] } | Array<{ sources?: SourceCitation[] }>>;
      stateDefaults?: Record<string, { sources?: SourceCitation[] } | Array<{ sources?: SourceCitation[] }>>;
    }>(path.join(dir, "data.json"));

    for (const [regionId, raw] of Object.entries(data.records ?? {})) {
      const items = Array.isArray(raw) ? raw : [raw];
      for (const item of items) {
        validateCitations(item.sources, registry.works, `plugin:${manifest.id}#records.${regionId}`);
        totalRecords++;
      }
    }
    for (const [stateCode, raw] of Object.entries(data.stateDefaults ?? {})) {
      const items = Array.isArray(raw) ? raw : [raw];
      for (const item of items) {
        validateCitations(item.sources, registry.works, `plugin:${manifest.id}#stateDefaults.${stateCode}`);
        totalStateDefaults++;
      }
    }
  }
  console.log(
    `verify:sources passed (${Object.keys(registry.works).length} works, ${pluginDirs.length} plugins, ${totalRecords} records, ${totalStateDefaults} stateDefaults)`
  );
}

main();
