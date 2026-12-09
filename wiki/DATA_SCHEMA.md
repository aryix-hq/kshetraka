# Kshetraka Atlas — Formal Data Framework & Schema Specification (v2.1)

> **Status**: Active Single Source of Truth (Hardened via Architect & PM Review)  
> **Enforced By**: `src/types/plugin.ts` (TypeScript) + Zod CI Gates (`verify:schema`, `verify:licenses`, `verify:sources`, `verify:geo`, `verify:bundle`)  
> **Companion ADR**: [`ADR-001`](./adr/ADR-001-MAP-ENGINE-AND-PLUGIN-ARCHITECTURE.md)

---

## 1. Layer 1: Canonical Geo & Alias Schema (`public/geo/regions-index.json`)

All plugins—whether modeling historical eras or modern cultural/earth-science data—key their records to a single canonical `regionId` (`camelCase` everywhere) matching the feature `id` in `india-regions.<hash>.topo.json`.

```typescript
export interface RegionIndexEntry {
  regionId: string;         // Deterministic ISO 3166-2 + LGD/Census numeric ID, e.g. "IN-KA-525"
  name: string;             // Modern display name, e.g. "Bengaluru Urban"
  stateCode: string;        // e.g. "IN-KA"
  stateName: string;        // e.g. "Karnataka"
  centroid: [number, number]; // [longitude, latitude]
  areaSqKm: number;         // Polygon area in km^2
  displayHint?: "standard" | "point-marker-below-zoom"; // For micro-enclaves/islands (Mahe, Yanam, Diu, Lakshadweep)
  aliases: string[];        // Legacy spellings, e.g. ["Bangalore", "Mysore State - Bangalore"]
}

export interface ScopedAliasEntry {
  alias: string;            // e.g. "Aurangabad"
  stateHint?: string;       // Disambiguates "IN-MH" vs "IN-BR"
  validFrom?: number;
  validTo?: number;
  regionIds: string[];      // Canonical regionId[]
}

export interface RegionsIndexFile {
  version: string;          // Pinned upstream vintage, e.g. "LGD-2025.1"
  baseMapLicense: LicenseMetadata; // DataMeet CC BY 4.0
  regions: Record<string, RegionIndexEntry>;
  scopedAliases: ScopedAliasEntry[];
}
```

### Geometry & Topology Rules
- **Pre-Projected Equal-Area TopoJSON**: Built via Mapshaper (`-simplify visvalingam 2% keep-shapes` + `-clean`) in **Albers Equal-Area Conic** (`parallels [12, 32]`, `center [79, 22]`) and named `.topo.json` so Cloudflare Edge serves `application/json` with Brotli compression.
- **Separate Boundary Layers**: TopoJSON contains `objects.districts`, `objects.externalBoundary`, `objects.controlLines`, and `objects.disputedZones` so Survey of India external borders and LoC/LAC overlays render cleanly without distorting district `areaSqKm`.

---

## 2. Layer 2: Shared Provenance & License Envelope

### 2.1 License Metadata (`LicenseMetadata`)
```typescript
export type OpenLicenseCode = "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "GODL-India";

export interface LicenseMetadata {
  licenseCode: OpenLicenseCode;
  licenseUrl: string;       // Must match canonical creativecommons.org URL for licenseCode
  attribution: string;
  shareAlikeRequired: boolean; // True ONLY when licenseCode === "CC-BY-SA-4.0"
}
```
> [!CAUTION]
> **ShareAlike Isolation**: Core code (`CC0-1.0`), `regions-index.json` (`CC-BY-4.0`), and Daily Quiz pools (`CC-BY-4.0`) exclude `CC-BY-SA-4.0` text. `CC-BY-SA-4.0` is isolated to standalone `MediaAsset` items or explicitly marked `shareAlikeRequired: true` plugins. `CC BY-NC` / `CC BY-ND` are **strictly rejected**.

### 2.2 Central Source Registry (`src/data/sources.json`) & `SourceCitation`
Shared historical atlases, primary records, and open datasets are registered once in `src/data/sources.json` and referenced by `sourceId`:

```typescript
export type SourceTier = "tier-1-academic" | "tier-1-primary" | "tier-2-open-data";
export type ConfidenceLevel = "high" | "medium" | "disputed";

export interface SourceWork {
  sourceId: string;         // e.g. "schwartzberg-1992", "gsi-lithology"
  tier: SourceTier;
  title: string;
  author: string;
  publication: string;
  year?: number;
  url?: string;             // Strict https:// allowlist
}

export interface SourceCitation {
  sourceId: string;         // Must exist in src/data/sources.json
  pageOrSection?: string;   // e.g. "First Schedule, Part A", "Vol. XI, p. 412"
  url?: string;             // Strict https:// allowlist
  confidence: ConfidenceLevel;
  note?: string;            // Neutral historiography / conflicting-source summary
}
```

### 2.3 Open Media Asset (`MediaAsset` + `src/data/media-lock.json`)
```typescript
export interface MediaAsset {
  url: string;              // Content-addressed R2 URL (https://media.<domain>/...) — Wikimedia mirrored at ingestion
  caption: string;
  creator: string;
  license: LicenseMetadata;
  sourceUrl: string;        // Upstream provenance page (https:// only)
}
```
PRs validate offline against `src/data/media-lock.json` (`sha256`, `mime`, `verifiedAt`); a weekly scheduled GitHub Action checks live link rot.

---

## 3. Layer 3: Polity / Sovereignty Dataset Schema (`polities` domain — `time-series`)

Pure declarative JSON (`manifest.json` + `data.json` — **zero `.ts`/`.tsx` files**), typically stored under `src/plugins/polities/<year>/`.

```typescript
export type SovereigntyStatus =
  | "direct"                // Direct administration (e.g., Part A/C/D State)
  | "princely-merger"       // Former princely state merged/integrated (e.g., Part B State)
  | "protectorate"          // Protectorate / treaty status
  | "tributary"             // Tributary / suzerain arrangement
  | "enclave"               // Foreign enclave (French Pondicherry, Portuguese Goa)
  | "disputed";             // Contested or transitional jurisdiction

export interface PolityDefinition {
  polityId: string;
  name: string;
  category: string;         // e.g. "Part A State", "Part B State", "Foreign Enclave"
  sovereignPower?: string;  // e.g. "Republic of India", "French Fourth Republic", "Portugal"
  paletteToken: string;     // Reference to colorblind-safe token in src/core/palettes.ts
  capital?: string;
}

export interface TemporalRegionSlice {
  polityId: string;
  sovereigntyStatus: SovereigntyStatus;
  rulingEntity: string;
  areaShareBps: number;     // Integer basis points 1..10000 (sum per regionId MUST equal 10000)
  areaSqKm?: number;
  transitionNote?: string;
  keywords?: string[];      // Explicit search terms (e.g. rulers, historical events, nicknames)
  storyIds?: string[];      // Optional lazy-loaded StoryInfographic pointers
  sources: SourceCitation[]; // Non-empty array required
}

export interface TemporalDataset {
  year: number;             // Display/route integer, e.g. 1956
  snapshotDate: string;     // ISO YYYY-MM-DD, e.g. "1956-11-01"
  eraLabel: string;         // e.g. "Republic of India — Constitution Day"
  geoScope: "republic-india" | "subcontinent-macro";
  coverageMode: "complete" | "partial";
  polities: Record<string, PolityDefinition>;
  // Phase 1 MVP state-level inheritance: applies to any regionId in stateCode unless overridden in records
  stateDefaults?: Record<string, TemporalRegionSlice[]>;
  // Multi-slice per regionId: supports split districts & enclaves cleanly
  records: Record<string, TemporalRegionSlice[]>;
}
```

---

## 4. Layer 4: Cultural & Regional Dataset Schema (`evergreen` or `time-series`)

Pure declarative JSON (`manifest.json` + `data.json`) under `src/plugins/<domain>/` (e.g., `src/plugins/art-forms/` for `evergreen`, or `src/plugins/languages/<year>/` for `time-series`).

```typescript
export interface CulturalCategory {
  categoryId: string;
  label: string;
  paletteToken: string;     // Colorblind-safe token from src/core/palettes.ts
}

export interface CulturalRegionRecord<TDetails = Record<string, unknown>> {
  regionId: string;
  primaryCategoryId: string;
  summary: string;
  tags: string[];
  keywords?: string[];      // Additional search terms beyond visible tags
  details: TDetails;
  media?: MediaAsset[];
  storyIds?: string[];      // Optional lazy-loaded StoryInfographic pointers
  sources: SourceCitation[];
}

export interface CulturalDataset<TDetails = Record<string, unknown>> {
  coverageMode: "complete" | "partial";
  year?: number;            // Present when manifest.temporalMode === "time-series"
  snapshotDate?: string;    // ISO YYYY-MM-DD when manifest.temporalMode === "time-series"
  categories: Record<string, CulturalCategory>;
  records: Record<string, CulturalRegionRecord<TDetails>>; // Keyed by regionId
}
```

- **`art-forms` (`evergreen`)**: `{ artFormName: string; discipline: "performing" | "visual" | "craft" | "textile"; traditionAge?: string; giStatus?: boolean }`
- **`languages` (`time-series` capable across years)**: `{ primaryLanguage: string; languageFamily: string; scripts: string[]; secondaryLanguages: string[]; speakerSharePct?: number }`
- **`food` (`evergreen` or `time-series`)**: `{ stapleBase: string; signatureDishes: string[]; giTags: string[]; dietaryNotes?: string }`
- **`crops` (`evergreen` or `time-series`)**: `{ agroClimaticZone: string; kharifCrops: string[]; rabiCrops: string[]; soilType: string }`
- **`stones-and-rocks` (`evergreen`, GSI)**: `{ rockType: "igneous" | "sedimentary" | "metamorphic"; geologicalEra: string; keyFormations: string[]; industrialUses: string[] }`
- **`mines-and-minerals` (`evergreen`, GSI / IBM)**: `{ primaryMinerals: string[]; majorBelts: string[]; mineTypes: string[] }`
- **`landmarks` (`evergreen`)**: `{ heritageType: "unesco" | "temple" | "fort" | "natural"; era: string; coordinates?: [number, number] }` *(validated as `[lon, lat]` inside India bounds `68.0..97.5`, `6.5..37.5`)*

---

## 5. Layer 5: Pure-Data Plugin Manifest & Runtime Hydration (`src/types/plugin.ts`)

Contributors author **`manifest.json` + `data.json`** only. `src/core/cards/` owns all TSX rendering based on `cardLayout`:

```typescript
export type CardLayoutType =
  | "temporal-polity"
  | "thematic-languages"
  | "thematic-food"
  | "thematic-crops"
  | "thematic-landmarks"
  | "thematic-kv";

export type TemporalMode = "evergreen" | "time-series";

export interface PluginManifest {
  id: string;               // e.g. "polities-1956", "languages-2026", "art-forms"
  domain: string;           // e.g. "polities", "languages", "art-forms", "food", "crops", "landmarks"
  temporalMode: TemporalMode; // "evergreen" (persists across all views) vs "time-series" (year-bound)
  name: string;
  description: string;
  year?: number;            // Required when temporalMode === "time-series"
  snapshotDate?: string;    // ISO YYYY-MM-DD when temporalMode === "time-series"
  cardLayout: CardLayoutType;
  keywords?: string[];      // Top-level dataset search keywords
  licenseMetadata: LicenseMetadata;
  sources: SourceCitation[];
}

export interface RegionPaint {
  primaryColor: string;
  secondaryColor?: string;
  pattern: "solid" | "hatched" | "split";
}
```

At Vite build time, `plugins-catalog.<hash>.json` (`<= 25 KB`) is emitted for instant shell startup, while each plugin's `data.<hash>.json` (with its embedded `SourceWork` slice) is lazy-fetched on demand:

```typescript
export interface PluginsCatalogFile {
  version: string;
  generatedAt: string;
  plugins: Array<PluginManifest & { dataUrl: string; recordCount: number }>;
}
```

---

## 6. Layer 6: Two-Tier Unified Search Index (`search-core` + lazy `search-stories`)

To stay under `<= 120 KB` compressed even at `1,500+` stories and `35+` plugins:
- **Tier 1 (`dist/data/search-core.<hash>.json`, `<= 40 KB` Brotli)**: Compact deduplicated entries for canonical districts, `scopedAliases` (with diacritic/transliteration folding), plugin manifests, polities, and years. Loaded on first search open and queried in `< 3 ms` via a lightweight prefix + Damerau-Levenshtein-1 matcher.
- **Tier 2 (`dist/data/search-stories.<hash>.json`, `<= 80 KB` Brotli)**: Lazy-loaded via `scheduler.yield()` for story/folklore search hits.

```typescript
export type SearchEntryKind = "region" | "polity" | "theme-record" | "story" | "year";

export interface SearchIndexEntry {
  id: string;
  kind: SearchEntryKind;
  title: string;            // Primary label (e.g., "Bengaluru Urban", "Mysore", "1956")
  subtitle: string;         // Preview context (e.g., "Karnataka · Alias: Bangalore")
  keywords: string[];       // Aliases, rulers, tags, state names (diacritic-folded)
  targetRegionId?: string;  // Pans MapCanvas & opens RegionDrawer
  targetPluginId?: string;  // Switches active layer/theme
  targetStoryId?: string;   // Opens StoryInfographic inside RegionDrawer
  targetYear?: number;      // Switches active /year/:year route
}
```

---

## 7. Layer 7: Infographic Stories, Folklore & Audio Narration (`dist/data/stories/<storyId>.<hash>.json`)

Lazy-loaded **only** when a user inspects a region/item with `storyIds`, keeping choropleth payloads fast (`< 100 ms`):

```typescript
export type NarrativeKind = "history" | "folklore" | "mixed";

export interface StoryTimelineStep {
  eraLabel: string;         // e.g. "16th Century", "1956"
  title: string;
  summary: string;          // Concise 1-2 sentences for infographic node
}

export interface StoryInfographic {
  storyId: string;
  regionId: string;
  domain: string;           // e.g. "landmarks", "art-forms", "food"
  title: string;
  narrativeKind: NarrativeKind;
  keywords?: string[];      // Search terms for characters, dynasties, myths, or places
  keyFacts: Array<{ label: string; value: string }>; // 3-4 infographic stat pills
  timelineSteps: StoryTimelineStep[];                // 3-5 chronological nodes
  folkloreCallout?: {
    label: string;          // e.g. "Oral Tradition / Folk Tale"
    summary: string;
  };
  audio?: {
    defaultLocale: string;    // e.g. "en-IN"
    tracks: Array<{
      locale: string;        // BCP-47 tag: "en-IN", "hi-IN", "ta-IN", "kn-IN", "fr-FR", etc.
      languageLabel: string; // e.g. "English (India)", "हिन्दी", "தமிழ்", "ಕನ್ನಡ"
      audioUrl?: string;     // Content-addressed R2 WebM Opus (.webm)
      fallbackAudioUrl?: string; // Universal MP4/AAC (.m4a) fallback for legacy iOS Safari
      transcriptUrl?: string; // Lazy-fetched script URL (only loaded if Web Speech fallback needed)
      ttsEngine?: string;    // e.g. "ai4bharat-indictts" | "kokoro-82m" | "piper"
      durationSec?: number;
    }>;
  };
  licenseMetadata: LicenseMetadata;
  sources: SourceCitation[];
}
```

---

## 8. Layer 8: Automated CI Validation Gates

| Script | Enforced Invariants |
| :--- | :--- |
| `npm run verify:schema` | Zod validation of `manifest.json` + `data.json`, `regionId` existence in `regions-index.json`, `sum(areaShareBps) === 10000`, `coverageMode === "complete"` completeness, `[lon, lat]` bounds, strict `https://` URLs, and neighbor $\Delta E_{2000}$ / CVD palette checks. |
| `npm run verify:licenses` | Validates `LicenseMetadata`, blocks `CC BY-NC` / `CC BY-ND`, enforces `CC-BY-SA-4.0` ShareAlike isolation, and checks `media-lock.json`. |
| `npm run verify:sources` | Ensures non-empty `SourceCitation[]` on every record and valid `sourceId` references in `src/data/sources.json`. |
| `npm run verify:geo` | Verifies `.topo.json` polygon integrity, `1:1` `regionId` parity with `regions-index.json`, and `neighbors.json` adjacency generation. |
| `npm run verify:bundle` | Fails CI if uncompressed `.topo.json` `> 1.5 MB`, initial compressed JS `> 350 KB`, `dist/` file count `>= 15,000` (early guard before CF Pages' `20,000` cap), `public/_routes.json` drifts from `/api/*`, or any data artifact exceeds its lightweight budget below. |

---

## 9. Layer 9: Cloudflare D1 Schemas & Strict API DTOs

```sql
-- 1. Quiz Daily Aggregates (1 row write per submission, zero secondary indexes)
CREATE TABLE IF NOT EXISTS quiz_daily_stats (
  quiz_date TEXT NOT NULL,
  question_id TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (quiz_date, question_id)
);

-- 2. Zero-Login /correct-data Moderation Queue (30-day auto-purge, zero PII)
CREATE TABLE IF NOT EXISTS correction_queue (
  id TEXT PRIMARY KEY,
  submitted_date TEXT NOT NULL,
  region_id TEXT NOT NULL,
  layer_slug TEXT NOT NULL,
  proposed_value TEXT NOT NULL, -- Max 500 chars, PII-scrubbed at Worker edge
  source_url TEXT NOT NULL,     -- Strict https://
  consent_accepted INTEGER NOT NULL CHECK (consent_accepted = 1),
  created_at TEXT NOT NULL
);

-- 3. Read-Only MCP Search Index (separate D1 DB rebuilt on deploy)
CREATE VIRTUAL TABLE IF NOT EXISTS regions_fts USING fts5(
  region_id UNINDEXED, title, subtitle, keywords, domain UNINDEXED
);
```

- **Zod `.strict()` API DTOs**: All `POST /api/quiz/submit`, `POST /api/correct-data`, and `POST /api/mcp` payloads reject unknown keys (`extra="forbid"`), enforce `regionId` regex `^[A-Z]{2}-[A-Z]{2,3}-\d+$`, reject JSON-RPC batch arrays, and enforce `body <= 8 KB`.

### 8.1 Lightweight Data Budgets & Optimization Rules
To guarantee `< 1.5s` 4G FCP and `< 100 ms` layer switching even as datasets grow:
1. **Minified Production JSON**: Build pipeline strips all whitespace from `dist/data/**/*.json` and serves with Brotli compression via Cloudflare Pages.
2. **State Inheritance (`stateDefaults`)**: Datasets where districts share state-level values omit redundant per-district rows, overriding only spotlight/split districts.
3. **Strict Per-Artifact Size Caps** (enforced by `npm run verify:bundle`):
   - `india-regions.<hash>.topo.json`: `<= 1.5 MB` uncompressed (`~280–420 KB` Brotli)
   - `plugins-catalog.<hash>.json`: `<= 25 KB` compressed
   - Per-plugin `data.<hash>.json`: `<= 150 KB` compressed (shard by `stateCode` if exceeded)
   - `search-core.<hash>.json`: `<= 40 KB` compressed; `search-stories.<hash>.json`: `<= 80 KB` compressed (`<= 120 KB` combined)
   - Lazy `stories/<storyId>.<hash>.json`: `<= 25 KB` per story (with per-locale transcripts externalized)
