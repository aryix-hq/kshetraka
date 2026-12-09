import { useEffect, useMemo, useState } from "react";
import type { Topology } from "topojson-specification";
import { initAnalyticsAndConsent } from "./core/analytics";
import { AttributionBar } from "./core/AttributionBar";
import { DynamicLegend } from "./core/DynamicLegend";
import { LayerSwitcher } from "./core/LayerSwitcher";
import { MapCanvas } from "./core/MapCanvas";
import type { ThemeMode } from "./core/palettes";
import { RegionDrawer } from "./core/RegionDrawer";
import { TimelineScrubber } from "./core/TimelineScrubber";
import { UnifiedSearch } from "./core/UnifiedSearch";
import sourcesJson from "./data/sources.json";
import { InfoPages, type InfoRoute } from "./pages/InfoPages";
import { LandingPage } from "./pages/LandingPage";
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
    const params = new URLSearchParams(window.location.search);
    const themeParam = params.get("theme");
    if (themeParam) return themeParam;
    const matchLayer = window.location.pathname.match(/^\/layer\/([a-z0-9-]+)/);
    if (matchLayer) return matchLayer[1];
    const matchYear = window.location.pathname.match(/^\/year\/(\d{3,4})/);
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
  const [inMapView, setInMapView] = useState<boolean>(detectInitialMapView);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    initAnalyticsAndConsent();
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
    setActiveFilterIds(new Set());
    if (!activePluginId || !activeManifest) {
      setDataset(null);
      return;
    }
    let cancelled = false;
    loadPluginDataset(activeManifest)
      .then((loaded) => {
        if (!cancelled && loaded) setDataset(loaded);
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

  const handleSearchSelect = (entry: SearchIndexEntry) => {
    if (entry.targetPluginId) {
      handleSelectPlugin(entry.targetPluginId);
    }
    if (entry.targetRegionId) {
      handleSelectRegion(entry.targetRegionId);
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

  const selectedRegion =
    selectedRegionId && regionsIndex
      ? regionsIndex.regions[selectedRegionId] ?? null
      : null;

  const pluginsList = catalog?.plugins ?? [];
  const timeSeriesPlugins = pluginsList.filter((p) => p.temporalMode === "time-series");

  const enterExplore = (pluginId?: string) => {
    setInMapView(true);
    const url = new URL(window.location.href);
    url.pathname = "/explore";
    if (pluginId) {
      setActivePluginId(pluginId);
      url.searchParams.set("theme", pluginId);
    }
    window.history.pushState({}, "", url.toString());
  };

  if (!inMapView) {
    return (
      <>
        <LandingPage
          plugins={pluginsList}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onExplore={enterExplore}
          onOpenInfo={(r) => setInfoRoute(r)}
        />
        {infoRoute && <InfoPages route={infoRoute} onClose={() => setInfoRoute(null)} />}
      </>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-canvas text-primary">
      <MapCanvas
        topology={topology}
        regionsIndex={regionsIndex}
        dataset={dataset}
        theme={theme}
        selectedRegionId={selectedRegionId}
        activeFilterIds={activeFilterIds}
        onSelectRegion={handleSelectRegion}
      />

      <header className="pointer-events-none fixed top-3 right-3 left-3 z-30 flex flex-wrap items-center justify-between gap-2 md:top-4 md:right-4 md:left-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-surface/95 px-3 py-1.5 shadow-md">
          <button
            type="button"
            onClick={() => {
              setInMapView(false);
              window.history.pushState({}, "", "/");
            }}
            className="min-h-11 font-display text-base font-semibold tracking-tight text-primary hover:text-accent"
          >
            Kshetraka
          </button>
          <UnifiedSearch onSelectEntry={handleSearchSelect} />
          <LayerSwitcher
            plugins={pluginsList}
            activePluginId={activePluginId}
            onSelectPlugin={handleSelectPlugin}
          />
        </div>

        <nav
          aria-label="Global links and theme"
          className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-surface/95 px-2 py-1 shadow-md"
        >
          <button
            type="button"
            onClick={() => setInfoRoute("sources")}
            className="min-h-11 rounded-lg px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
          >
            Sources
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("support")}
            className="min-h-11 rounded-lg px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
          >
            Support
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("privacy")}
            className="min-h-11 rounded-lg px-2.5 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => setInfoRoute("correct-data")}
            className="min-h-11 rounded-lg px-2.5 text-xs font-medium text-accent hover:bg-subtle"
          >
            Correct Data
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="min-h-11 min-w-11 rounded-lg border border-[var(--border-subtle)] bg-elevated px-3 text-xs font-medium text-primary hover:bg-subtle"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </nav>
      </header>

      {!activePluginId && pluginsList.length > 0 && (
        <div
          aria-label="Quick-Start Datasets"
          className="pointer-events-none fixed right-4 bottom-14 left-4 z-20 flex flex-wrap justify-center gap-2"
        >
          {pluginsList.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPlugin(p.id)}
              className="pointer-events-auto min-h-11 rounded-full border border-[var(--border-strong)] bg-surface/95 px-4 text-xs font-medium text-primary shadow-md hover:border-[var(--accent-primary)]"
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="pointer-events-auto min-h-11 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--text-inverse)] shadow-md hover:bg-[var(--accent-primary-hover)]"
          >
            Surprise Me
          </button>
        </div>
      )}

      <div className="pointer-events-none fixed bottom-12 left-3 z-20 md:bottom-14 md:left-4">
        <DynamicLegend
          items={legendItems}
          activeFilterIds={activeFilterIds}
          onToggleFilter={toggleFilter}
          onClearFilters={() => setActiveFilterIds(new Set())}
        />
      </div>

      <div className="pointer-events-none fixed right-0 bottom-12 left-0 z-30 flex flex-col items-center gap-1.5">
        <TimelineScrubber
          activeManifest={activeManifest}
          availableTimeSeries={timeSeriesPlugins}
          onSelectYearPlugin={(id) => handleSelectPlugin(id)}
        />
        {activeManifest?.temporalMode === "time-series" && activeManifest.domain === "polities" && (
          <p className="rounded bg-surface/90 px-2.5 py-0.5 text-[11px] text-muted shadow">
            Historical depiction for archival reference only; not a modern Survey of India boundary.
          </p>
        )}
      </div>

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

      <RegionDrawer
        region={selectedRegion}
        activeManifest={activeManifest}
        dataset={dataset}
        allPlugins={pluginsList}
        sourcesRegistry={sourcesJson.works as Record<string, SourceWork>}
        onClose={() => handleSelectRegion(null)}
        onSelectPlugin={(id) => handleSelectPlugin(id)}
      />

      {infoRoute && <InfoPages route={infoRoute} onClose={() => setInfoRoute(null)} />}
    </div>
  );
}
