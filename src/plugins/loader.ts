import { resolvePaletteHex, type ThemeMode } from "../core/palettes";
import type {
  CulturalDataset,
  CulturalRegionRecord,
  PluginManifest,
  PluginsCatalogFile,
  RegionPaint,
  RegionsIndexFile,
  TemporalDataset,
  TemporalRegionSlice
} from "../types/plugin";

export type LoadedDataset = TemporalDataset | CulturalDataset;

export interface ResolvedRenderPaint extends RegionPaint {
  sliceStops?: Array<{ color: string; shareBps: number; disputed: boolean }>;
}

const MAX_CACHE_ENTRIES = 10;
const datasetCache = new Map<string, LoadedDataset>();
let catalogCache: PluginsCatalogFile | null = null;
let regionsIndexCache: RegionsIndexFile | null = null;
let activeController: AbortController | null = null;
let latestRequestId = 0;

function lruGet(key: string): LoadedDataset | undefined {
  const val = datasetCache.get(key);
  if (!val) return undefined;
  datasetCache.delete(key);
  datasetCache.set(key, val);
  return val;
}

function lruSet(key: string, value: LoadedDataset): void {
  if (datasetCache.has(key)) {
    datasetCache.delete(key);
  } else if (datasetCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = datasetCache.keys().next().value;
    if (oldestKey) datasetCache.delete(oldestKey);
  }
  datasetCache.set(key, value);
}

export async function loadRegionsIndex(): Promise<RegionsIndexFile> {
  if (regionsIndexCache) return regionsIndexCache;
  const res = await fetch("/geo/regions-index.json");
  if (!res.ok) throw new Error(`Failed to load regions index (${res.status})`);
  regionsIndexCache = (await res.json()) as RegionsIndexFile;
  return regionsIndexCache;
}

export async function loadPluginsCatalog(): Promise<PluginsCatalogFile> {
  if (catalogCache) return catalogCache;
  const res = await fetch("/data/plugins-catalog.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`Failed to load plugins catalog (${res.status})`);
  catalogCache = (await res.json()) as PluginsCatalogFile;
  return catalogCache;
}

export async function loadPluginDataset(
  manifest: PluginManifest & { dataUrl: string },
  opts?: { signal?: AbortSignal }
): Promise<LoadedDataset | null> {
  const cached = lruGet(manifest.id);
  if (cached) return cached;

  if (activeController) {
    activeController.abort();
  }
  const controller = new AbortController();
  activeController = controller;
  const requestId = ++latestRequestId;

  const signal = opts?.signal ?? controller.signal;
  const res = await fetch(manifest.dataUrl, { signal, cache: "no-cache" });
  if (!res.ok) throw new Error(`Failed to load plugin ${manifest.id} (${res.status})`);
  const parsed = (await res.json()) as LoadedDataset;

  if (requestId !== latestRequestId) {
    return null;
  }
  lruSet(manifest.id, parsed);
  return parsed;
}

export async function loadPluginDatasetIsolated(
  pluginId: string,
  dataUrl: string
): Promise<LoadedDataset> {
  const cached = lruGet(pluginId);
  if (cached) return cached;
  const res = await fetch(dataUrl);
  if (!res.ok) throw new Error(`Failed to load plugin ${pluginId} (${res.status})`);
  const parsed = (await res.json()) as LoadedDataset;
  lruSet(pluginId, parsed);
  return parsed;
}

export function isTemporalDataset(ds: LoadedDataset): ds is TemporalDataset {
  return "polities" in ds;
}

export function getTemporalSlices(
  ds: TemporalDataset,
  regionId: string,
  stateCode?: string
): TemporalRegionSlice[] | null {
  if (Object.hasOwn(ds.records, regionId)) {
    return ds.records[regionId];
  }
  if (stateCode && ds.stateDefaults && Object.hasOwn(ds.stateDefaults, stateCode)) {
    return ds.stateDefaults[stateCode];
  }
  return null;
}

export function getCulturalRecord(
  ds: CulturalDataset,
  regionId: string,
  stateCode?: string
): CulturalRegionRecord | null {
  if (Object.hasOwn(ds.records, regionId)) {
    return ds.records[regionId];
  }
  if (stateCode && ds.stateDefaults && Object.hasOwn(ds.stateDefaults, stateCode)) {
    return { regionId, ...ds.stateDefaults[stateCode] };
  }
  return null;
}

export function resolveRegionPaint(
  dataset: LoadedDataset | null,
  regionId: string,
  stateCode: string | undefined,
  theme: ThemeMode,
  unmappedFill: string,
  disputedStripe: string,
  activeFilterIds?: Set<string>
): ResolvedRenderPaint {
  if (!dataset) {
    return { primaryColor: unmappedFill, pattern: "solid" };
  }

  if (isTemporalDataset(dataset)) {
    const slices = getTemporalSlices(dataset, regionId, stateCode);
    if (!slices || slices.length === 0) {
      return { primaryColor: unmappedFill, pattern: "solid" };
    }
    const sorted = [...slices].sort((a, b) => b.areaShareBps - a.areaShareBps);
    const primaryPolity = dataset.polities[sorted[0].polityId];
    if (!primaryPolity) {
      return { primaryColor: unmappedFill, pattern: "solid" };
    }

    const matchesFilter =
      !activeFilterIds ||
      activeFilterIds.size === 0 ||
      sorted.some((s) => activeFilterIds.has(s.polityId) || activeFilterIds.has(s.rulingEntity));

    if (!matchesFilter) {
      return { primaryColor: unmappedFill, pattern: "solid" };
    }

    const primaryColor = resolvePaletteHex(primaryPolity.paletteToken, theme);
    if (sorted.length === 1) {
      const isDisputed =
        sorted[0].sovereigntyStatus === "disputed" ||
        sorted[0].sovereigntyStatus === "protectorate";
      return {
        primaryColor,
        secondaryColor: isDisputed ? disputedStripe : undefined,
        pattern: isDisputed ? "hatched" : "solid"
      };
    }

    const secondaryPolity = dataset.polities[sorted[1].polityId];
    return {
      primaryColor,
      secondaryColor: secondaryPolity
        ? resolvePaletteHex(secondaryPolity.paletteToken, theme)
        : disputedStripe,
      pattern: "split",
      sliceStops: sorted.map((s) => ({
        color: resolvePaletteHex(
          dataset.polities[s.polityId]?.paletteToken ?? "deccan-slate",
          theme
        ),
        shareBps: s.areaShareBps,
        disputed: s.sovereigntyStatus === "disputed"
      }))
    };
  }

  // For exact-district ("partial") datasets (dams, power plants, mines, parks, peaks, sites, ports),
  // NEVER fall back to stateDefaults when painting the map — color only the exact mapped districts.
  const record =
    dataset.coverageMode === "partial"
      ? Object.hasOwn(dataset.records, regionId)
        ? dataset.records[regionId]
        : null
      : getCulturalRecord(dataset, regionId, stateCode);
  if (!record) {
    return { primaryColor: unmappedFill, pattern: "solid" };
  }
  if (activeFilterIds && activeFilterIds.size > 0 && !activeFilterIds.has(record.primaryCategoryId)) {
    return { primaryColor: unmappedFill, pattern: "solid" };
  }
  const cat = dataset.categories[record.primaryCategoryId];
  return {
    primaryColor: cat ? resolvePaletteHex(cat.paletteToken, theme) : unmappedFill,
    pattern: "solid"
  };
}

export function getDatasetLegendItems(
  dataset: LoadedDataset | null,
  theme: ThemeMode
): Array<{ id: string; label: string; color: string; category?: string }> {
  if (!dataset) return [];
  if (isTemporalDataset(dataset)) {
    const byEntity = new Map<string, { id: string; label: string; color: string; category?: string }>();
    const allSlices = [
      ...Object.values(dataset.stateDefaults ?? {}).flat(),
      ...Object.values(dataset.records ?? {}).flat()
    ];
    for (const slice of allSlices) {
      if (!slice.rulingEntity || byEntity.has(slice.rulingEntity)) continue;
      const polity = dataset.polities[slice.polityId];
      if (!polity) continue;
      byEntity.set(slice.rulingEntity, {
        id: slice.rulingEntity,
        label: slice.rulingEntity,
        category: polity.category,
        color: resolvePaletteHex(polity.paletteToken, theme)
      });
    }
    if (byEntity.size > 0) {
      return Array.from(byEntity.values()).sort((a, b) => a.label.localeCompare(b.label));
    }
    return Object.values(dataset.polities).map((p) => ({
      id: p.polityId,
      label: p.name,
      category: p.category,
      color: resolvePaletteHex(p.paletteToken, theme)
    }));
  }
  return Object.values(dataset.categories).map((c) => ({
    id: c.categoryId,
    label: c.label,
    color: resolvePaletteHex(c.paletteToken, theme)
  }));
}
