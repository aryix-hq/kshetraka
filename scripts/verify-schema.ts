import path from "node:path";
import { z } from "zod";
import { isValidPaletteToken } from "../src/core/palettes";
import { findPluginDirs, isStrictHttpsUrl, PLUGINS_DIR, readJson, walkFiles } from "./shared";

const HttpsUrl = z.string().refine(isStrictHttpsUrl, "Must be a valid public https:// URL");

const LicenseSchema = z.object({
  licenseCode: z.enum(["CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0", "GODL-India"]),
  licenseUrl: HttpsUrl,
  attribution: z.string().min(3).max(300),
  shareAlikeRequired: z.boolean()
}).strict();

const CitationSchema = z.object({
  sourceId: z.string().min(2).max(100),
  pageOrSection: z.string().max(160).optional(),
  url: HttpsUrl.optional(),
  confidence: z.enum(["high", "medium", "disputed"]),
  note: z.string().max(500).optional()
}).strict();

const ManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  domain: z.string().regex(/^[a-z0-9-]+$/),
  temporalMode: z.enum(["evergreen", "time-series"]),
  name: z.string().min(2).max(120),
  description: z.string().min(5).max(500),
  year: z.number().int().optional(),
  snapshotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  cardLayout: z.enum([
    "temporal-polity",
    "thematic-languages",
    "thematic-food",
    "thematic-crops",
    "thematic-landmarks",
    "thematic-kv"
  ]),
  reviewStatus: z.enum(["community", "curated", "expert-reviewed"]).optional(),
  lastVerifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  editorialNote: z.string().max(600).optional(),
  keywords: z.array(z.string().max(60)).max(30).optional(),
  licenseMetadata: LicenseSchema,
  sources: z.array(CitationSchema).min(1)
}).strict();

const FORBIDDEN_PLUGIN_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);

function main() {
  for (const file of walkFiles(PLUGINS_DIR)) {
    const ext = path.extname(file).toLowerCase();
    if (FORBIDDEN_PLUGIN_EXTS.has(ext) && path.basename(file) !== "loader.ts") {
      throw new Error(`Executable code forbidden in plugins directory: ${file}`);
    }
  }

  const pluginDirs = findPluginDirs();
  for (const dir of pluginDirs) {
    const manifest = ManifestSchema.parse(readJson(path.join(dir, "manifest.json")));
    if (manifest.temporalMode === "time-series" && (manifest.year === undefined || !manifest.snapshotDate)) {
      throw new Error(`Plugin ${manifest.id} is time-series but missing year or snapshotDate`);
    }
    const data = readJson<Record<string, unknown>>(path.join(dir, "data.json"));
    const paletteMap = (data.polities ?? data.categories ?? {}) as Record<string, { paletteToken?: string }>;
    for (const [key, item] of Object.entries(paletteMap)) {
      if (!item.paletteToken || !isValidPaletteToken(item.paletteToken)) {
        throw new Error(`Plugin ${manifest.id} entry ${key} uses unregistered paletteToken: ${item.paletteToken}`);
      }
    }
    if (data.records && typeof data.records === "object") {
      for (const [regionId, val] of Object.entries(data.records as Record<string, unknown>)) {
        if (Array.isArray(val)) {
          const sum = val.reduce((acc, s) => acc + Number((s as { areaShareBps?: number }).areaShareBps ?? 0), 0);
          if (sum !== 10000) {
            throw new Error(`Plugin ${manifest.id} region ${regionId} areaShareBps sum is ${sum} (must equal 10000)`);
          }
        }
      }
    }
  }
  console.log(`verify:schema passed (${pluginDirs.length} plugins validated)`);
}

main();
