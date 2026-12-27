import { useEffect, useMemo, useRef, useState } from "react";
import type { Topology } from "topojson-specification";
import { trackPageView } from "./core/analytics";
import { AttributionBar } from "./core/AttributionBar";
import { preloadDomainAudio } from "./core/audioUrl";
import { DynamicLegend } from "./core/DynamicLegend";
import { ElectionsPanel } from "./core/ElectionsPanel";
import { ExploreRail } from "./core/ExploreRail";
import { AtlasBrowser } from "./core/AtlasBrowser";
import { MapCanvas } from "./core/MapCanvas";
import { resolvePaletteHex, type ThemeMode } from "./core/palettes";
import { RegionDrawer } from "./core/RegionDrawer";
import { StoryRail } from "./core/StoryRail";
import { TimelineScrubber } from "./core/TimelineScrubber";
import { UnifiedSearch } from "./core/UnifiedSearch";
import sourcesJson from "./data/sources.json";
import { InfoPages, type InfoRoute } from "./pages/InfoPages";
import { LandingPage } from "./pages/LandingPage";
import { QuizPage } from "./pages/QuizPage";
import {
  getDatasetLegendItems,
  loadPluginDataset,
  loadPluginsCatalog,
  loadRegionsIndex,
  type LoadedDataset
} from "./plugins/loader";
import type {
  PluginsCatalogFile,
  RegionsIndexFile,
  SearchIndexEntry,
  SourceWork
} from "./types/plugin";

function detectInitialInfoRoute(): InfoRoute | null {
  const p = window.location.pathname.replace(/\/$/, "");
  if (p === "/sources") return "sources";
  if (p === "/privacy") return "privacy";
  if (p === "/support") return "support";
  if (p === "/correct-data") return "correct-data";
  if (p === "/mcp") return "mcp";
  return null;
}

function detectInitialMapView(): boolean {
  const p = window.location.pathname.replace(/\/$/, "");
  const params = new URLSearchParams(window.location.search);
  if (
    p === "/explore" ||
    p.startsWith("/layer/") ||
    p.startsWith("/year/") ||
    params.has("theme") ||
    params.has("region")
  ) {
    return true;
  }
  return false;
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark"
  );
  const [topology, setTopology] = useState<Topology | null>(null);
  const [regionsIndex, setRegionsIndex] = useState<RegionsIndexFile | null>(null);
  const [catalog, setCatalog] = useState<PluginsCatalogFile | null>(null);
  const [activePluginId, setActivePluginId] = useState<string | null>(() => {
    const LEGACY_REDIRECTS: Record<string, string> = {
      "major-mines": "mines-and-minerals",
      "major-factories": "industries-of-india"
    };
    const params = new URLSearchParams(window.location.search);
    const themeParam = params.get("theme");
    if (themeParam) return LEGACY_REDIRECTS[themeParam] ?? themeParam;
    const matchLayer = window.location.pathname.match(/^\/layer\/([a-z0-9-]+)/);
    if (matchLayer) return LEGACY_REDIRECTS[matchLayer[1]] ?? matchLayer[1];
    const matchYear = window.location.pathname.match(/^\/year\/(-?\d{1,4}|[0-9]+bce)/i);
    if (matchYear) return `polities-${matchYear[1]}`;
    return null;
  });
  const [dataset, setDataset] = useState<LoadedDataset | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("region");
  });
  const [activeFilterIds, setActiveFilterIds] = useState<Set<string>>(new Set());
  const [infoRoute, setInfoRoute] = useState<InfoRoute | null>(detectInitialInfoRoute);
  const [quizOpen, setQuizOpen] = useState<boolean>(
    () => window.location.pathname.replace(/\/$/, "") === "/quiz"
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [electionOverlay, setElectionOverlay] = useState<{
    topology: Topology | null;
    fills: Record<string, string> | null;
    meta: Record<string, { name: string; stateName: string; stateCode?: string }> | null;
  }>({ topology: null, fills: null, meta: null });
  const [domainGeo, setDomainGeo] = useState<{
    pluginId: string | null;
    topology: Topology | null;
    meta: Record<string, { name: string; stateName: string; categoryId: string; summary: string }> | null;
  }>({ pluginId: null, topology: null, meta: null });
  const [polityGeo, setPolityGeo] = useState<{
    pluginId: string | null;
    topology: Topology | null;
    meta: Record<
      string,
      { name: string; stateName: string; polityId: string; category: string; paletteToken: string; sampleRegionId: string }
    > | null;
  }>({ pluginId: null, topology: null, meta: null });
  const [subcontinentTopo, setSubcontinentTopo] = useState<Topology | null>(null);
  const [extSitesData, setExtSitesData] = useState<
    Array<{ id: string; label: string; extId: string; x: number; y: number; domain: string }>
  >([]);
  const [inMapView, setInMapView] = useState<boolean>(detectInitialMapView);
  const [initialStoryOpen, setInitialStoryOpen] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("story") === "1";
  });
  const [flyToRegionId, setFlyToRegionId] = useState<string | null>(null);
  const [stateScope, setStateScope] = useState<{ stateCode: string; stateName: string } | null>(null);
  const [initialStateParam] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("state");
    return s && /^IN-\d{2}$/.test(s) ? s : null;
  });
  const [mapCanvasEl, setMapCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [showStateBorders, setShowStateBorders] = useState<boolean>(() => {
    try {
      return localStorage.getItem("kshetraka-border-states") !== "false";
    } catch {
      return true;
    }
  });
  const [showDistrictBorders, setShowDistrictBorders] = useState<boolean>(() => {
    try {
      return localStorage.getItem("kshetraka-border-districts") !== "false";
    } catch {
      return true;
    }
  });
  const [loadError, setLoadError] = useState<string | null>(null);
  const [comparePluginId, setComparePluginId] = useState<string | null>(null);
  const [compareDataset, setCompareDataset] = useState<LoadedDataset | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem("kshetraka-border-states", String(showStateBorders));
      localStorage.setItem("kshetraka-border-districts", String(showDistrictBorders));
    } catch {
      // Ignore storage errors
    }
  }, [showStateBorders, showDistrictBorders]);

  useEffect(() => {
    const onPopState = () => {
      setInMapView(detectInitialMapView());
      setInfoRoute(detectInitialInfoRoute());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("kshetraka-theme", theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetch("/geo/india-regions.topo.json").then((r) => {
        if (!r.ok) throw new Error("Failed to load base map geometry");
        return r.json() as Promise<Topology>;
      }),
      loadRegionsIndex(),
      loadPluginsCatalog().catch(() => ({
        version: "1.0.0",
        generatedAt: "",
        plugins: []
      }))
    ])
      .then(([topo, idx, cat]) => {
        if (!mounted) return;
        setTopology(topo);
        setRegionsIndex(idx);
        setCatalog(cat);
      })
      .catch((err: Error) => {
        if (mounted) setLoadError(err.message);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const activeManifest = useMemo(
    () => catalog?.plugins.find((p) => p.id === activePluginId) ?? null,
    [catalog, activePluginId]
  );

  useEffect(() => {
    if (!initialStateParam || !regionsIndex) return;
    const match = Object.values(regionsIndex.regions).find((r) => r.stateCode === initialStateParam);
    if (match) {
      setStateScope({ stateCode: match.stateCode, stateName: match.stateName });
    }
  }, [initialStateParam, regionsIndex]);

  const lastTrackedPathRef = useRef<string | null>(null);
  useEffect(() => {
    const pagePath = infoRoute
      ? `/${infoRoute}`
      : quizOpen
        ? "/quiz"
        : inMapView
          ? `${window.location.pathname}${window.location.search}`
          : "/";
    if (lastTrackedPathRef.current === pagePath) return;
    lastTrackedPathRef.current = pagePath;
    trackPageView(pagePath, activeManifest ? `${activeManifest.name} — Kshetraka Atlas` : document.title);
  }, [inMapView, infoRoute, quizOpen, activePluginId, activeManifest]);

  useEffect(() => {
    setActiveFilterIds(new Set());
    if (!activePluginId || !activeManifest) {
      setDataset(null);
      setLoadError(null);
      return;
    }
    let cancelled = false;
    // Clear stale dataset while the newly selected plugin loads
    setDataset(null);
    loadPluginDataset(activeManifest)
      .then((loaded) => {
        if (!cancelled && loaded) {
          setDataset(loaded);
          setLoadError(null);
        }
      })
      .catch((err: Error) => {
        if (!cancelled && err.name !== "AbortError") {
          setLoadError(err.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activePluginId, activeManifest]);

  const handleSelectPlugin = (pluginId: string | null) => {
    setActivePluginId(pluginId);
    setFlyToRegionId(null);
    const url = new URL(window.location.href);
    if (pluginId) {
      url.searchParams.set("theme", pluginId);
    } else {
      url.searchParams.delete("theme");
    }
    window.history.replaceState({}, "", url.toString());
  };

  const handleSelectRegion = (regionId: string | null) => {
    setSelectedRegionId(regionId);
    const url = new URL(window.location.href);
    if (regionId) {
      url.searchParams.set("region", regionId);
    } else {
      url.searchParams.delete("region");
    }
    window.history.replaceState({}, "", url.toString());
  };

  const handleSelectStateScope = (scope: { stateCode: string; stateName: string } | null) => {
    setStateScope(scope);
    const url = new URL(window.location.href);
    if (scope) {
      url.searchParams.set("state", scope.stateCode);
    } else {
      url.searchParams.delete("state");
    }
    window.history.replaceState({}, "", url.toString());
  };

  const handleSearchSelect = (entry: SearchIndexEntry) => {
    if (entry.targetPluginId) {
      handleSelectPlugin(entry.targetPluginId);
    }
    if (entry.targetStateCode && entry.targetStateName) {
      handleSelectStateScope({ stateCode: entry.targetStateCode, stateName: entry.targetStateName });
      handleSelectRegion(null);
      setFlyToRegionId(null);
    } else {
      handleSelectStateScope(null);
    }
    if (entry.targetRegionId) {
      handleSelectRegion(entry.targetRegionId);
      setFlyToRegionId(entry.targetRegionId);
    }
  };

  const handleSurpriseMe = () => {
    const keys = regionsIndex ? Object.keys(regionsIndex.regions) : [];
    if (keys.length === 0) return;
    const pick = keys[Math.floor(Math.random() * keys.length)];
    if (!activePluginId && pluginsList.length > 0) {
      handleSelectPlugin(pluginsList[0].id);
    }
    handleSelectRegion(pick);
    setFlyToRegionId(pick);
  };

  const legendItems = useMemo(
    () => getDatasetLegendItems(dataset, theme),
    [dataset, theme]
  );

  const toggleFilter = (id: string) => {
    setActiveFilterIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Use crisp canonical 641-district polygons (india-regions.topo.json) instead of
  // dissolved ZONE-* overlays that produced self-intersecting ring tears.
  const DOMAIN_GEO_URLS: Record<string, string> = {};

  const activeDomainGeoUrl = activeManifest ? DOMAIN_GEO_URLS[activeManifest.id] : undefined;

  useEffect(() => {
    if (!activeDomainGeoUrl || !activeManifest) {
      setDomainGeo({ pluginId: null, topology: null, meta: null });
      return;
    }
    let cancelled = false;
    Promise.all([
      fetch(activeDomainGeoUrl).then((r) => (r.ok ? (r.json() as Promise<Topology>) : null)),
      fetch("/geo/domain-geo-index.json").then((r) =>
        r.ok
          ? (r.json() as Promise<
              Record<string, Record<string, { name: string; stateName: string; categoryId: string; summary: string }>>
            >)
          : null
      )
    ])
      .then(([topo, idx]) => {
        if (cancelled) return;
        setDomainGeo({
          pluginId: activeManifest.id,
          topology: topo,
          meta: idx ? idx[activeManifest.id] ?? null : null
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeDomainGeoUrl, activeManifest?.id]);

  const domainOverlay = useMemo(() => {
    if (!domainGeo.topology || !domainGeo.meta || domainGeo.pluginId !== activeManifest?.id) {
      return null;
    }
    const colorByCat = new Map(legendItems.map((it) => [it.id, it.color]));
    const fills: Record<string, string> = {};
    for (const [zid, info] of Object.entries(domainGeo.meta)) {
      const baseColor = colorByCat.get(info.categoryId) ?? "#6B8E9B";
      fills[zid] =
        activeFilterIds.size > 0 && !activeFilterIds.has(info.categoryId)
          ? "rgba(120,110,96,0.2)"
          : baseColor;
    }
    return { topology: domainGeo.topology, fills, meta: domainGeo.meta };
  }, [domainGeo, activeManifest?.id, legendItems, activeFilterIds]);

  // Use crisp canonical 641-district india-regions.topo.json for all polities
  // (dissolved polities/*.topo.json had 68-80 unclosed rings / self-crossing spikes).
  const isHistoricPolity = false;

  useEffect(() => {
    if (!isHistoricPolity || !activeManifest) {
      setPolityGeo({ pluginId: null, topology: null, meta: null });
      return;
    }
    let cancelled = false;
    Promise.all([
      fetch(`/geo/polities/${activeManifest.id}.topo.json`).then((r) =>
        r.ok ? (r.json() as Promise<Topology>) : null
      ),
      fetch("/geo/polities-geo-index.json").then((r) =>
        r.ok
          ? (r.json() as Promise<
              Record<
                string,
                Record<
                  string,
                  {
                    name: string;
                    stateName: string;
                    polityId: string;
                    category: string;
                    paletteToken: string;
                    sampleRegionId: string;
                  }
                >
              >
            >)
          : null
      )
    ])
      .then(([topo, idx]) => {
        if (cancelled) return;
        setPolityGeo({
          pluginId: activeManifest.id,
          topology: topo,
          meta: idx ? idx[activeManifest.id] ?? null : null
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isHistoricPolity, activeManifest?.id]);

  const polityOverlay = useMemo(() => {
    if (!polityGeo.topology || !polityGeo.meta || polityGeo.pluginId !== activeManifest?.id) {
      return null;
    }
    const fills: Record<string, string> = {};
    for (const [zid, info] of Object.entries(polityGeo.meta)) {
      const baseColor = resolvePaletteHex(info.paletteToken, theme);
      fills[zid] =
        activeFilterIds.size > 0 && !activeFilterIds.has(info.polityId) && !activeFilterIds.has(info.category)
          ? "rgba(120,110,96,0.2)"
          : baseColor;
    }
    return { topology: polityGeo.topology, fills, meta: polityGeo.meta };
  }, [polityGeo, activeManifest?.id, theme, activeFilterIds]);

  const selectedRegion = useMemo(() => {
    if (!selectedRegionId || !regionsIndex) return null;
    if (regionsIndex.regions[selectedRegionId]) return regionsIndex.regions[selectedRegionId];
    if (selectedRegionId.startsWith("POLITY-") && polityGeo.meta?.[selectedRegionId]) {
      const p = polityGeo.meta[selectedRegionId];
      if (p.sampleRegionId && regionsIndex.regions[p.sampleRegionId]) {
        return regionsIndex.regions[p.sampleRegionId];
      }
    }
    if (selectedRegionId.startsWith("ZONE-") && domainGeo.meta?.[selectedRegionId]) {
      const z = domainGeo.meta[selectedRegionId];
      // Map clicked scientific zone to a representative district in that category
      if (dataset && "records" in dataset && dataset.records) {
        const matchRid = Object.entries(dataset.records).find(
          ([, rec]) => !Array.isArray(rec) && rec.primaryCategoryId === z.categoryId
        )?.[0];
        if (matchRid && regionsIndex.regions[matchRid]) return regionsIndex.regions[matchRid];
      }
      return {
        regionId: selectedRegionId,
        name: z.name,
        stateCode: "IN-07",
        stateName: z.stateName,
        centroid: [78.96, 20.59] as [number, number],
        areaSqKm: 0,
        aliases: []
      };
    }
    return null;
  }, [selectedRegionId, regionsIndex, domainGeo.meta, dataset]);

  const pluginsList = catalog?.plugins ?? [];
  const timeSeriesPlugins = pluginsList.filter((p) => p.temporalMode === "time-series");

  const enterExplore = (pluginId?: string, openStory = false) => {
    setInMapView(true);
    setInitialStoryOpen(openStory);
    const url = new URL(window.location.href);
    url.pathname = "/explore";
    if (pluginId) {
      setActivePluginId(pluginId);
      url.searchParams.set("theme", pluginId);
    }
    if (openStory) {
      url.searchParams.set("story", "1");
    } else {
      url.searchParams.delete("story");
    }
    window.history.pushState({}, "", url.toString());
  };

  const isElectionDomain =
    activeManifest?.domain === "centre-elections" ||
    activeManifest?.domain === "state-elections" ||
    activeManifest?.domain === "rajya-sabha";

  // Standardized UI: always render collapsible DynamicLegend inside the left rail (no bottom pill clipping).
  const usePillLegend = false;

  const showSubcontinentNeighbors = Boolean(
    activeManifest &&
      (activeManifest.domain === "polities" ||
        activeManifest.domain === "archaeological-sites" ||
        activeManifest.domain === "physiography-and-passes" ||
        activeManifest.domain === "historic-battles")
  );

  useEffect(() => {
    if (!showSubcontinentNeighbors || subcontinentTopo) return;
    Promise.all([
      fetch("/geo/subcontinent-context.topo.json").then((r) => (r.ok ? (r.json() as Promise<Topology>) : null)),
      fetch("/geo/ext-sites.json").then((r) =>
        r.ok
          ? (r.json() as Promise<{ sites: Array<{ id: string; label: string; extId: string; x: number; y: number; domain: string }> }>)
          : null
      )
    ])
      .then(([topo, sitesJson]) => {
        if (topo) setSubcontinentTopo(topo);
        if (sitesJson?.sites) setExtSitesData(sitesJson.sites);
      })
      .catch(() => {});
  }, [showSubcontinentNeighbors, subcontinentTopo]);

  const activeExtSites = useMemo(() => {
    if (!activeManifest || !showSubcontinentNeighbors) return null;
    // Never leak archaeological/pass pins onto polities or unrelated maps
    if (activeManifest.domain === "polities" || activeManifest.domain === "historic-battles") {
      return null;
    }
    return extSitesData.filter((s) => s.domain === activeManifest.domain);
  }, [activeManifest, showSubcontinentNeighbors, extSitesData]);

  // Historical empire extents across neighboring territories (archival approximations)
  const activeExtFills = useMemo<Record<string, { color: string; label?: string }> | null>(() => {
    if (!activeManifest || activeManifest.domain !== "polities" || !activeManifest.year) return null;
    const yr = activeManifest.year;
    if (yr >= 1947) return null;
    const c = (tok: Parameters<typeof resolvePaletteHex>[0]) => resolvePaletteHex(tok, theme);
    const MAP: Record<number, Record<string, { color: string; label?: string }>> = {
      300: {
        "EXT-PK": { color: c("indus-cerulean"), label: "Kushan Frontier" },
        "EXT-AF": { color: c("indus-cerulean"), label: "Kushan / Sassanid" },
        "EXT-LK": { color: c("peacock-teal"), label: "Anuradhapura" }
      },
      500: {
        "EXT-BD": { color: c("marigold-amber"), label: "Gupta / Vanga" },
        "EXT-PK": { color: c("vermilion-terracotta"), label: "Alchon Huns" },
        "EXT-AF": { color: c("vermilion-terracotta"), label: "Alchon Huns" },
        "EXT-LK": { color: c("peacock-teal"), label: "Anuradhapura" }
      },
      750: {
        "EXT-BD": { color: c("cardamom-sage"), label: "Pala Empire" },
        "EXT-CN-XZ": { color: c("deccan-slate"), label: "Tibetan Empire" },
        "EXT-PK": { color: c("indus-cerulean"), label: "Sindh / Arab Frontier" }
      },
      1025: {
        "EXT-LK": { color: c("peacock-teal"), label: "Chola (Polonnaruwa)" },
        "EXT-PK": { color: c("indus-cerulean"), label: "Ghaznavid Empire" },
        "EXT-AF": { color: c("indus-cerulean"), label: "Ghaznavid Empire" },
        "EXT-BD": { color: c("cardamom-sage"), label: "Pala Empire" },
        "EXT-MM": { color: c("peacock-teal"), label: "Chola Maritime Reach → SE Asia" }
      },
      1250: {
        "EXT-PK": { color: c("ochre-saffron"), label: "Delhi Sultanate" },
        "EXT-BD": { color: c("cardamom-sage"), label: "Bengal Frontier" },
        "EXT-MM": { color: c("deccan-slate"), label: "Pagan Kingdom" },
        "EXT-LK": { color: c("peacock-teal"), label: "Polonnaruwa" }
      },
      1526: {
        "EXT-AF": { color: c("ochre-saffron"), label: "Early Mughal (Kabul)" },
        "EXT-PK": { color: c("ochre-saffron"), label: "Early Mughal" },
        "EXT-BD": { color: c("cardamom-sage"), label: "Bengal Sultanate" }
      },
      1600: {
        "EXT-AF": { color: c("ochre-saffron"), label: "Mughal Empire" },
        "EXT-PK": { color: c("ochre-saffron"), label: "Mughal Empire" },
        "EXT-BD": { color: c("ochre-saffron"), label: "Mughal (Bengal Subah)" }
      },
      1700: {
        "EXT-AF": { color: c("ochre-saffron"), label: "Mughal Empire" },
        "EXT-PK": { color: c("ochre-saffron"), label: "Mughal Empire" },
        "EXT-BD": { color: c("ochre-saffron"), label: "Mughal (Bengal Subah)" }
      },
      1800: {
        "EXT-PK": { color: c("indus-cerulean"), label: "Sikh / Durrani Frontier" },
        "EXT-AF": { color: c("deccan-slate"), label: "Durrani Empire" },
        "EXT-NP": { color: c("vermilion-terracotta"), label: "Gorkha Kingdom" },
        "EXT-BD": { color: c("coral-rust"), label: "British Bengal" },
        "EXT-LK": { color: c("coral-rust"), label: "British Ceylon" }
      },
      1857: {
        "EXT-PK": { color: c("coral-rust"), label: "British India" },
        "EXT-BD": { color: c("coral-rust"), label: "British Bengal" },
        "EXT-MM": { color: c("coral-rust"), label: "British Lower Burma" },
        "EXT-LK": { color: c("coral-rust"), label: "British Ceylon" }
      },
      1905: {
        "EXT-PK": { color: c("coral-rust"), label: "British Raj" },
        "EXT-BD": { color: c("coral-rust"), label: "Bengal Partition (1905)" },
        "EXT-MM": { color: c("coral-rust"), label: "British Raj (Burma)" },
        "EXT-LK": { color: c("coral-rust"), label: "British Ceylon" }
      }
    };
    return MAP[yr] ?? null;
  }, [activeManifest, theme]);

  useEffect(() => {
    if (activeManifest?.domain) {
      preloadDomainAudio(activeManifest.domain);
    }
  }, [activeManifest?.domain]);

  useEffect(() => {
    if (!isElectionDomain) {
      setElectionOverlay({ topology: null, fills: null, meta: null });
    }
  }, [isElectionDomain]);

  useEffect(() => {
    if (!activeManifest || activeManifest.domain !== "polities") {
      setComparePluginId(null);
      setCompareDataset(null);
      return;
    }
    if (!comparePluginId || comparePluginId === activeManifest.id) {
      setCompareDataset(null);
      return;
    }
    const target = pluginsList.find((p) => p.id === comparePluginId);
    if (!target) {
      setCompareDataset(null);
      return;
    }
    let cancelled = false;
    loadPluginDataset(target)
      .then((loaded) => {
        if (!cancelled && loaded) setCompareDataset(loaded);
      })
      .catch(() => {
        if (!cancelled) setCompareDataset(null);
      });
    return () => {
      cancelled = true;
    };
  }, [comparePluginId, activeManifest?.id, activeManifest?.domain, pluginsList]);

  const compareManifest = useMemo(
    () => (comparePluginId ? pluginsList.find((p) => p.id === comparePluginId) ?? null : null),
    [comparePluginId, pluginsList]
  );

  const compareDiffIds = useMemo<Set<string> | null>(() => {
    if (
      !comparePluginId ||
      !dataset ||
      !compareDataset ||
      !regionsIndex ||
      activeManifest?.domain !== "polities"
    ) {
      return null;
    }
    const normalizeEntity = (raw: string): string =>
      raw
        .toLowerCase()
        .replace(/\([^)]*\)/g, " ")
        .replace(/\b(state of|union territory of|province of|chief commissioner's province|province|state|part [a-d]|territory|islands|and)\b/g, " ")
        .replace(/&/g, " ")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

    const primaryOf = (ds: LoadedDataset, rid: string): string | null => {
      if (!("stateDefaults" in ds) || !("records" in ds)) return null;
      const sc = regionsIndex.regions[rid]?.stateCode ?? rid.slice(0, 5);
      const recs = (ds.records as Record<string, unknown>)[rid];
      const defs = (ds.stateDefaults as Record<string, unknown>)[sc];
      const arr = (Array.isArray(recs) ? recs : Array.isArray(defs) ? defs : null) as
        | Array<{ polityId?: string; rulingEntity?: string; areaShareBps?: number }>
        | null;
      if (!arr || arr.length === 0) return null;
      let best = arr[0];
      for (const a of arr) {
        if ((a.areaShareBps ?? 0) > (best.areaShareBps ?? 0)) best = a;
      }
      const politiesMap = "polities" in ds ? (ds.polities as Record<string, { name?: string }>) : {};
      const label = politiesMap[best.polityId ?? ""]?.name ?? best.rulingEntity ?? best.polityId;
      return label ? normalizeEntity(label) : null;
    };
    const changed = new Set<string>();
    for (const rid of Object.keys(regionsIndex.regions)) {
      const a = primaryOf(dataset, rid);
      const b = primaryOf(compareDataset, rid);
      if (a !== b) changed.add(rid);
    }
    return changed;
  }, [comparePluginId, dataset, compareDataset, regionsIndex, activeManifest?.domain]);

  if (!inMapView) {
    return (
      <>
        <LandingPage
          plugins={pluginsList}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onExplore={enterExplore}
          onOpenInfo={(r) => setInfoRoute(r)}
          onOpenQuiz={() => setQuizOpen(true)}
        />
        {infoRoute && <InfoPages route={infoRoute} onClose={() => setInfoRoute(null)} />}
        {quizOpen && (
          <QuizPage
            onClose={() => setQuizOpen(false)}
            onExploreTopic={(pluginId, regionId) => {
              setQuizOpen(false);
              if (regionId) setSelectedRegionId(regionId);
              enterExplore(pluginId, false);
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-canvas text-primary">
      <main aria-label="Interactive Map of India" className="h-full w-full">
        <MapCanvas
          topology={topology}
          regionsIndex={regionsIndex}
          dataset={dataset}
          theme={theme}
          selectedRegionId={selectedRegionId}
          flyToRegionId={flyToRegionId}
          stateScopeCode={stateScope?.stateCode ?? null}
          activeFilterIds={activeFilterIds}
          showStateBorders={showStateBorders}
          showDistrictBorders={showDistrictBorders}
          hasOpenDrawer={!isElectionDomain && Boolean(selectedRegion)}
          electionTopology={
            isElectionDomain
              ? electionOverlay.topology
              : compareDiffIds
                ? null
                : polityOverlay?.topology ?? domainOverlay?.topology ?? null
          }
          electionFills={
            isElectionDomain
              ? electionOverlay.fills
              : compareDiffIds
                ? null
                : polityOverlay?.fills ?? domainOverlay?.fills ?? null
          }
          electionMeta={
            isElectionDomain
              ? electionOverlay.meta
              : compareDiffIds
                ? null
                : polityOverlay?.meta ?? domainOverlay?.meta ?? null
          }
          subcontinentTopology={showSubcontinentNeighbors ? subcontinentTopo : null}
          extFills={activeExtFills}
          extSites={activeExtSites}
          compareDiffIds={compareDiffIds}
          onSelectRegion={handleSelectRegion}
          onCanvasReady={setMapCanvasEl}
        />
      </main>

      <header className="pointer-events-none fixed top-2.5 right-2.5 left-2.5 z-30 flex items-center justify-between gap-2 md:top-3 md:right-4 md:left-4">
        <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-surface/95 px-2.5 py-1 shadow-md md:flex-initial md:overflow-visible">
          <button
            type="button"
            onClick={() => {
              setInMapView(false);
              window.history.pushState({}, "", "/");
            }}
            className="min-h-11 shrink-0 font-display text-base font-semibold tracking-tight text-primary hover:text-accent"
          >
            Kshetraka
          </button>
          <UnifiedSearch activeDomain={activeManifest?.domain} plugins={pluginsList} onSelectEntry={handleSearchSelect} />
          <AtlasBrowser
            plugins={pluginsList}
            activePluginId={activePluginId}
            onSelectPlugin={handleSelectPlugin}
            onSurpriseMe={handleSurpriseMe}
          />
          <div role="group" aria-label="Boundary layers" className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setShowStateBorders((v) => !v)}
              aria-pressed={showStateBorders}
              className={`min-h-11 rounded-lg border px-2.5 text-xs font-medium transition ${
                showStateBorders
                  ? "border-[var(--accent-primary)] bg-subtle text-primary"
                  : "border-[var(--border-subtle)] bg-elevated text-muted hover:text-primary"
              }`}
            >
              States
            </button>
            <button
              type="button"
              onClick={() => setShowDistrictBorders((v) => !v)}
              aria-pressed={showDistrictBorders}
              className={`min-h-11 rounded-lg border px-2.5 text-xs font-medium transition ${
                showDistrictBorders
                  ? "border-[var(--accent-primary)] bg-subtle text-primary"
                  : "border-[var(--border-subtle)] bg-elevated text-muted hover:text-primary"
              }`}
            >
              Districts
            </button>
          </div>
        </div>

        <nav
          aria-label="Global links and theme"
          className="pointer-events-auto relative flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-surface/95 px-1.5 py-1 shadow-md md:gap-1.5 md:px-2"
        >
          <button
            type="button"
            onClick={() => setQuizOpen(true)}
            className="hidden min-h-11 rounded-lg px-2.5 text-xs font-medium text-accent hover:bg-subtle lg:inline-flex lg:items-center"
          >
            Daily Quiz
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("sources")}
            className="hidden min-h-11 rounded-lg px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary md:inline-flex md:items-center"
          >
            Sources
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("mcp")}
            className="hidden min-h-11 rounded-lg px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary lg:inline-flex lg:items-center"
          >
            MCP
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("support")}
            className="hidden min-h-11 rounded-lg px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary md:inline-flex md:items-center"
          >
            Support
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("privacy")}
            className="hidden min-h-11 rounded-lg px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary md:inline-flex md:items-center"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("correct-data")}
            className="hidden min-h-11 rounded-lg px-2.5 text-xs font-medium text-accent hover:bg-subtle lg:inline-flex lg:items-center"
          >
            Correct Data
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="min-h-11 min-w-11 rounded-lg border border-[var(--border-subtle)] bg-elevated px-2.5 text-xs font-medium text-primary hover:bg-subtle md:px-3"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label="More navigation and boundary options"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-elevated text-sm font-semibold text-primary hover:bg-subtle md:hidden"
          >
            ⋯
          </button>
          {mobileMenuOpen && (
            <div className="absolute top-14 right-0 z-50 flex w-48 flex-col gap-1 rounded-xl border border-[var(--border-strong)] bg-surface p-2 shadow-xl md:hidden">
              <button
                type="button"
                onClick={() => setShowStateBorders((v) => !v)}
                aria-pressed={showStateBorders}
                className="flex min-h-11 items-center justify-between rounded-lg px-3 text-xs font-medium text-primary hover:bg-subtle"
              >
                <span>State Borders</span>
                <span className="text-accent">{showStateBorders ? "On" : "Off"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDistrictBorders((v) => !v)}
                aria-pressed={showDistrictBorders}
                className="flex min-h-11 items-center justify-between rounded-lg px-3 text-xs font-medium text-primary hover:bg-subtle"
              >
                <span>District Borders</span>
                <span className="text-accent">{showDistrictBorders ? "On" : "Off"}</span>
              </button>
              <hr className="my-0.5 border-[var(--border-subtle)]" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setQuizOpen(true);
                }}
                className="flex min-h-11 items-center rounded-lg px-3 text-xs font-medium text-accent hover:bg-subtle"
              >
                Daily Quiz
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setInfoRoute("sources");
                }}
                className="flex min-h-11 items-center rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle"
              >
                Sources
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setInfoRoute("mcp");
                }}
                className="flex min-h-11 items-center rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle"
              >
                MCP
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setInfoRoute("support");
                }}
                className="flex min-h-11 items-center rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle"
              >
                Support
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setInfoRoute("privacy");
                }}
                className="flex min-h-11 items-center rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setInfoRoute("correct-data");
                }}
                className="flex min-h-11 items-center rounded-lg px-3 text-xs font-medium text-accent hover:bg-subtle"
              >
                Correct Data
              </button>
            </div>
          )}
        </nav>
      </header>

      {!activePluginId && !selectedRegion && (
        <ExploreRail
          pluginCount={pluginsList.length}
          regionsIndex={regionsIndex}
          onSelectPlugin={(id, openStory) => enterExplore(id, Boolean(openStory))}
          onJumpRegion={(rid) => {
            handleSelectRegion(rid);
            setFlyToRegionId(rid);
          }}
          onOpenQuiz={() => setQuizOpen(true)}
          onSurpriseMe={handleSurpriseMe}
        />
      )}

      <div
        className={`pointer-events-none fixed top-20 left-3 z-20 w-[min(80vw,360px)] flex-col justify-between gap-2 md:left-4 ${
          selectedRegion && !isElectionDomain ? "hidden md:flex" : "flex"
        } ${
          activeManifest?.temporalMode === "time-series" && !isElectionDomain
            ? "bottom-32 md:bottom-28"
            : "bottom-12 md:bottom-14"
        }`}
      >
        {isElectionDomain && activeManifest ? (
          <ElectionsPanel
            initialMode={
              activeManifest.domain === "rajya-sabha"
                ? "rajya-sabha"
                : activeManifest.domain === "state-elections"
                  ? "vidhan-sabha"
                  : "lok-sabha"
            }
            initialYear={activeManifest.year}
            selectedRegionId={selectedRegionId}
            regionsIndex={regionsIndex}
            onSelectRegion={handleSelectRegion}
            onMapOverlayChange={setElectionOverlay}
          />
        ) : (
          <>
            <StoryRail
              activeManifest={activeManifest}
              dataset={dataset}
              regionsIndex={regionsIndex}
              timeSeriesPlugins={timeSeriesPlugins}
              initialOpenStory={initialStoryOpen}
              stateScope={stateScope}
              onClearStateScope={() => handleSelectStateScope(null)}
              mapCanvas={mapCanvasEl}
              onSelectPlugin={(id) => handleSelectPlugin(id)}
              onFocusRegion={(rid) => {
                setFlyToRegionId(rid);
              }}
              onInspectRegion={(rid) => {
                handleSelectRegion(rid);
                setFlyToRegionId(rid);
              }}
            />
            {!usePillLegend && (
              <DynamicLegend
                items={legendItems}
                activeFilterIds={activeFilterIds}
                onToggleFilter={toggleFilter}
                onClearFilters={() => setActiveFilterIds(new Set())}
              />
            )}
          </>
        )}
      </div>

      {usePillLegend && (
        <div
          className={`pointer-events-none fixed right-3 bottom-12 left-3 z-20 flex justify-center md:left-[380px] ${
            selectedRegion ? "md:right-[400px]" : "md:right-20"
          }`}
        >
          <DynamicLegend
            variant="pill"
            items={legendItems}
            activeFilterIds={activeFilterIds}
            onToggleFilter={toggleFilter}
            onClearFilters={() => setActiveFilterIds(new Set())}
          />
        </div>
      )}

      {!isElectionDomain && (
        <div
          className={`pointer-events-none fixed right-0 bottom-12 left-0 z-30 flex flex-col items-center gap-1.5 md:left-[380px] ${
            selectedRegion ? "md:right-[400px]" : "md:right-20"
          }`}
        >
          {compareDiffIds && compareManifest && activeManifest && (
            <div
              role="status"
              aria-label="Era comparison summary"
              className="pointer-events-auto flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-elevated/95 px-3.5 py-1.5 text-xs shadow-lg"
            >
              <span className="font-mono font-semibold text-accent">
                {activeManifest.year} vs {compareManifest.year}
              </span>
              <span aria-hidden="true" className="text-muted">
                ·
              </span>
              <span className="text-secondary">
                {compareDiffIds.size} districts changed
              </span>
              <button
                type="button"
                onClick={() => {
                  const prevActive = activeManifest.id;
                  setComparePluginId(prevActive);
                  handleSelectPlugin(compareManifest.id);
                }}
                className="min-h-8 rounded-full border border-[var(--border-subtle)] bg-surface px-2.5 text-[11px] font-medium text-primary hover:border-[var(--accent-primary)]"
              >
                Swap
              </button>
              <button
                type="button"
                aria-label="Exit compare mode"
                onClick={() => setComparePluginId(null)}
                className="min-h-8 rounded-full px-2 text-[11px] font-medium text-muted hover:bg-subtle hover:text-primary"
              >
                ×
              </button>
            </div>
          )}
          <TimelineScrubber
            activeManifest={activeManifest}
            availableTimeSeries={timeSeriesPlugins}
            onSelectYearPlugin={(id) => handleSelectPlugin(id)}
            comparePluginId={comparePluginId}
            onCompareChange={setComparePluginId}
          />
          {activeManifest?.temporalMode === "time-series" && activeManifest.domain === "polities" && (
            <p className="rounded bg-surface/90 px-2.5 py-0.5 text-xs text-muted shadow">
              Historical depiction for archival reference only; not a modern Survey of India boundary.
            </p>
          )}
        </div>
      )}

      <div className="pointer-events-none fixed right-3 bottom-2 left-3 z-10 flex justify-end md:right-4 md:bottom-3">
        <AttributionBar activeManifest={activeManifest} />
      </div>

      {loadError && (
        <div
          role="alert"
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[var(--border-strong)] bg-elevated px-4 py-2 text-xs text-primary shadow-lg"
        >
          {loadError}
        </div>
      )}

      {!isElectionDomain && (
        <RegionDrawer
          region={selectedRegion}
          activeManifest={activeManifest}
          dataset={dataset}
          allPlugins={pluginsList}
          sourcesRegistry={sourcesJson.works as Record<string, SourceWork>}
          onClose={() => handleSelectRegion(null)}
          onSelectPlugin={(id) => handleSelectPlugin(id)}
        />
      )}

      {infoRoute && <InfoPages route={infoRoute} onClose={() => setInfoRoute(null)} />}
    </div>
  );
}
