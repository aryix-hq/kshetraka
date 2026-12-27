import { useEffect, useMemo, useRef, useState } from "react";
import type { PluginManifest } from "../types/plugin";

type CatalogEntry = PluginManifest & { dataUrl: string; recordCount?: number };

interface AtlasBrowserProps {
  plugins: CatalogEntry[];
  activePluginId: string | null;
  onSelectPlugin: (pluginId: string | null) => void;
  onSurpriseMe?: () => void;
}

const RECENT_KEY = "kshetraka-recent-datasets";

function readRecentIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const LENS_GROUPS: Array<{ id: string; label: string; domains: string[] }> = [
  {
    id: "history",
    label: "History & Polities",
    domains: ["polities", "historic-battles", "archaeological-sites", "ports-and-trade-routes"]
  },
  {
    id: "elections",
    label: "Elections",
    domains: ["centre-elections", "state-elections", "rajya-sabha"]
  },
  {
    id: "earth",
    label: "Earth & Ecology",
    domains: [
      "rivers",
      "soils-of-india",
      "stones-and-rocks",
      "climate-and-monsoon",
      "physiography-and-passes",
      "biodiversity",
      "wildlife-and-fauna",
      "birds-of-india",
      "vegetation-and-forests"
    ]
  },
  {
    id: "energy",
    label: "Energy & Industry",
    domains: ["dams-and-hydro", "power-plants", "mines-and-minerals", "industries-of-india"]
  },
  {
    id: "culture",
    label: "Culture & Food",
    domains: ["languages", "food", "crops", "textiles", "art-forms", "gi-tags"]
  },
  {
    id: "heritage",
    label: "Heritage & Shrines",
    domains: ["unesco-heritage", "temples-and-shrines", "landmarks"]
  }
];

function groupForDomain(domain: string): string {
  for (const g of LENS_GROUPS) {
    if (g.domains.includes(domain)) return g.id;
  }
  return "culture";
}

export function AtlasBrowser({
  plugins,
  activePluginId,
  onSelectPlugin,
  onSurpriseMe
}: AtlasBrowserProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [temporalFilter, setTemporalFilter] = useState<"all" | "evergreen" | "time-series">("all");
  const [recentIds, setRecentIds] = useState<string[]>(readRecentIds);

  const activePlugin = plugins.find((p) => p.id === activePluginId) ?? null;

  const openBrowser = () => {
    dialogRef.current?.showModal();
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        openBrowser();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Roll up time-series plugins by domain when not explicitly searching a year
  const { groups, displayItems } = useMemo(() => {
    const groupCounts = new Map<string, number>();
    const seriesByDomain = new Map<string, CatalogEntry[]>();
    const evergreen: CatalogEntry[] = [];

    for (const p of plugins) {
      if (p.temporalMode === "time-series") {
        const list = seriesByDomain.get(p.domain) ?? [];
        list.push(p);
        seriesByDomain.set(p.domain, list);
      } else {
        evergreen.push(p);
        const gid = groupForDomain(p.domain);
        groupCounts.set(gid, (groupCounts.get(gid) ?? 0) + 1);
      }
    }
    for (const [d] of seriesByDomain) {
      const gid = groupForDomain(d);
      groupCounts.set(gid, (groupCounts.get(gid) ?? 0) + 1);
    }

    const q = query.trim().toLowerCase();
    const cards: Array<{
      key: string;
      plugin: CatalogEntry;
      title: string;
      subtitle: string;
      eraCount?: number;
      yearSpan?: string;
    }> = [];

    // When searching with a query, search individual plugins (including specific years like "1956")
    if (q) {
      for (const p of plugins) {
        if (domainFilter !== "all" && groupForDomain(p.domain) !== domainFilter) continue;
        if (temporalFilter !== "all" && p.temporalMode !== temporalFilter) continue;
        const hay = `${p.name} ${p.description} ${p.domain} ${p.year ?? ""} ${(p.keywords ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) continue;
        cards.push({
          key: p.id,
          plugin: p,
          title: p.name,
          subtitle: p.description
        });
      }
    } else {
      for (const p of evergreen) {
        if (domainFilter !== "all" && groupForDomain(p.domain) !== domainFilter) continue;
        if (temporalFilter !== "all" && temporalFilter !== "evergreen") continue;
        cards.push({
          key: p.id,
          plugin: p,
          title: p.name,
          subtitle: p.description
        });
      }
      for (const [domain, list] of seriesByDomain) {
        if (domainFilter !== "all" && groupForDomain(domain) !== domainFilter) continue;
        if (temporalFilter !== "all" && temporalFilter !== "time-series") continue;
        const sorted = [...list].sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
        const latest = sorted[sorted.length - 1];
        const firstYear = sorted[0]?.year;
        const lastYear = latest?.year;
        cards.push({
          key: `series:${domain}`,
          plugin: latest,
          title: domain === "polities" ? "Polities & States Timeline" : latest.name,
          subtitle:
            domain === "polities"
              ? "Constitutional & territorial evolution of India across eras (scrub years after loading)."
              : latest.description,
          eraCount: sorted.length,
          yearSpan: firstYear && lastYear ? `${firstYear}–${lastYear}` : undefined
        });
      }
    }

    return {
      groups: LENS_GROUPS.map((g) => ({ ...g, count: groupCounts.get(g.id) ?? 0 })).filter((g) => g.count > 0),
      displayItems: cards
    };
  }, [plugins, query, domainFilter, temporalFilter]);

  const choosePlugin = (id: string | null) => {
    if (id) {
      const next = [id, ...recentIds.filter((x) => x !== id)].slice(0, 5);
      setRecentIds(next);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
    onSelectPlugin(id);
    dialogRef.current?.close();
    setQuery("");
  };

  const recentPlugins = recentIds
    .map((id) => plugins.find((p) => p.id === id))
    .filter((p): p is CatalogEntry => Boolean(p));

  const triggerLabel = activePlugin
    ? activePlugin.domain === "polities"
      ? `Polities (${activePlugin.year ?? ""})`
      : activePlugin.name
    : "Blank Canvas (India Today)";

  return (
    <>
      <button
        type="button"
        onClick={openBrowser}
        aria-label="Open Atlas dataset browser"
        className="pointer-events-auto flex min-h-11 max-w-[230px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs font-medium text-primary hover:bg-subtle"
      >
        <span className="truncate">{triggerLabel}</span>
        <span className="shrink-0 text-muted" aria-hidden="true">
          ▾
        </span>
        <kbd className="hidden shrink-0 rounded border border-[var(--border-subtle)] bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted md:inline">
          ⌘J
        </kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Atlas Dataset Browser"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current.close();
        }}
        className="m-auto w-[min(94vw,760px)] rounded-2xl border border-[var(--border-strong)] bg-surface p-0 text-primary shadow-2xl backdrop:bg-black/60"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter datasets by topic, year, or keyword (e.g. rivers, 1956, languages)…"
            aria-label="Filter datasets"
            className="min-h-11 w-full bg-transparent text-sm text-primary placeholder:text-muted focus-visible:outline-none"
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle"
          >
            Esc
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-elevated/60 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDomainFilter("all")}
              className={`min-h-11 rounded-full px-3 text-xs font-medium transition ${
                domainFilter === "all"
                  ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                  : "bg-surface text-secondary hover:bg-subtle"
              }`}
            >
              All ({plugins.length})
            </button>
            {groups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setDomainFilter(g.id)}
                className={`min-h-11 rounded-full px-3 text-xs font-medium transition ${
                  domainFilter === g.id
                    ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                    : "bg-surface text-secondary hover:bg-subtle"
                }`}
              >
                {g.label} ({g.count})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {(["all", "evergreen", "time-series"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTemporalFilter(mode)}
                className={`min-h-11 rounded-lg px-2.5 text-xs font-medium capitalize ${
                  temporalFilter === mode
                    ? "bg-subtle font-semibold text-primary ring-1 ring-[var(--border-strong)]"
                    : "text-muted hover:text-primary"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => choosePlugin(null)}
              className={`min-h-11 rounded-lg border px-3 text-xs font-medium ${
                activePluginId === null
                  ? "border-[var(--accent-primary)] bg-subtle text-primary"
                  : "border-[var(--border-subtle)] bg-elevated text-secondary hover:text-primary"
              }`}
            >
              Blank Canvas (India Today)
            </button>
            {onSurpriseMe && (
              <button
                type="button"
                onClick={() => {
                  dialogRef.current?.close();
                  onSurpriseMe();
                }}
                className="min-h-11 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
              >
                Surprise Me
              </button>
            )}
          </div>

          {!query && recentPlugins.length > 0 && (
            <section aria-label="Recently viewed datasets" className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Recently Viewed
              </p>
              <div className="flex flex-wrap gap-1.5">
                {recentPlugins.map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => choosePlugin(rp.id)}
                    className="min-h-11 rounded-full border border-[var(--border-subtle)] bg-elevated px-3 text-xs text-secondary hover:border-[var(--accent-primary)] hover:text-primary"
                  >
                    {rp.name}
                  </button>
                ))}
              </div>
            </section>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            {displayItems.map((item) => {
              const isSelected = activePluginId === item.plugin.id || (item.eraCount && activePlugin?.domain === item.plugin.domain);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => choosePlugin(item.plugin.id)}
                  className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-subtle/80"
                      : "border-[var(--border-subtle)] bg-elevated hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
                        {item.plugin.domain}
                      </span>
                      <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted">
                        {item.yearSpan ? `${item.yearSpan} · ${item.eraCount} eras` : item.plugin.temporalMode}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-primary">{item.title}</p>
                    <p className="line-clamp-2 text-xs text-secondary">{item.subtitle}</p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span>{item.plugin.licenseMetadata.licenseCode}</span>
                    {typeof item.plugin.recordCount === "number" && item.plugin.recordCount > 0 && (
                      <span className="font-mono">{item.plugin.recordCount} featured records</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {displayItems.length === 0 && (
            <p className="py-6 text-center text-xs text-muted">
              No datasets match &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
