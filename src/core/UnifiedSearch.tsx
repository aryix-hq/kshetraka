import { useEffect, useMemo, useRef, useState } from "react";
import type { PluginManifest, SearchIndexEntry } from "../types/plugin";

interface UnifiedSearchProps {
  activeDomain?: string;
  plugins?: Array<PluginManifest & { dataUrl: string }>;
  onSelectEntry: (entry: SearchIndexEntry) => void;
}

const DOMAIN_SYNONYMS: Record<string, string[]> = {
  food: ["food", "foods", "eat", "cuisine", "cuisines", "dish", "dishes", "culinary", "sweet", "sweets", "thali", "gi food", "odop", "famous"],
  landmarks: ["landmark", "landmarks", "historic", "historical", "monument", "monuments", "heritage", "temple", "temples", "fort", "forts", "unesco"],
  "art-forms": ["art", "arts", "art form", "art forms", "dance", "dances", "craft", "crafts", "painting", "folk"],
  rivers: ["river", "rivers", "basin", "basins", "water"],
  languages: ["language", "languages", "spoken", "dialect", "dialects", "script"],
  crops: ["crop", "crops", "agriculture", "farming", "spice", "spices", "tea", "coffee"],
  polities: ["polity", "polities", "state", "states", "history", "borders", "reorganisation"],
  "stones-and-rocks": ["stone", "stones", "rock", "rocks", "granite", "marble", "basalt", "sandstone", "geology", "gsi"],
  "mines-and-minerals": ["mine", "mines", "mineral", "minerals", "coal", "iron", "bauxite", "copper", "gold", "lithium", "mica"],
  "soils-of-india": ["soil", "soils", "alluvial", "regur", "black soil", "laterite", "arid soil", "icar"],
  "industries-of-india": ["industry", "industries", "manufacturing", "factory", "factories", "steel", "it", "textiles", "corridor"],
  "wildlife-and-fauna": ["animal", "animals", "wildlife", "tiger", "lion", "rhino", "snow leopard", "national park", "fauna"],
  "birds-of-india": ["bird", "birds", "avian", "sanctuary", "bustard", "sarus", "hornbill", "flamingo"],
  "vegetation-and-forests": ["vegetation", "forest", "forests", "evergreen", "deciduous", "mangrove", "alpine", "shola"],
  "centre-elections": ["centre election", "centre elections", "lok sabha", "rajya sabha", "parliament", "prime minister", "eci"],
  "state-elections": ["state election", "state elections", "vidhan sabha", "assembly", "chief minister", "mla"]
};

function fold(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function UnifiedSearch({ activeDomain, plugins = [], onSelectEntry }: UnifiedSearchProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<SearchIndexEntry[] | null>(null);
  const loadedShardsRef = useRef<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const openSearch = async () => {
    dialogRef.current?.showModal();
    setTimeout(() => inputRef.current?.focus(), 20);
    let baseEntries = entries;
    if (!baseEntries && !loading) {
      setLoading(true);
      try {
        const [res, cwRes] = await Promise.all([
          fetch("/data/search-core.json"),
          fetch("/data/district-crosswalk.json").catch(() => null)
        ]);
        if (res.ok) {
          baseEntries = (await res.json()) as SearchIndexEntry[];
          if (cwRes && cwRes.ok) {
            const cw = (await cwRes.json()) as {
              districtCrosswalk?: Array<{
                modernName: string;
                state: string;
                parentRegionId: string;
                parentName2011: string;
                change: string;
                year: number;
              }>;
              stateChanges?: Array<{
                stateCode: string;
                legacyName: string;
                officialName: string;
                effectiveDate: string;
              }>;
            };
            const aliasEntries: SearchIndexEntry[] = [];
            for (const item of cw.districtCrosswalk ?? []) {
              aliasEntries.push({
                id: `cw:${item.parentRegionId}:${fold(item.modernName)}`,
                kind: "region",
                title: item.modernName,
                subtitle: `${item.state} · ${item.change === "rename" ? "Renamed from" : "Split from"} ${item.parentName2011} (${item.year})`,
                keywords: [fold(item.modernName), fold(item.parentName2011), fold(item.state)],
                targetRegionId: item.parentRegionId
              });
            }
            for (const sc of cw.stateChanges ?? []) {
              if (sc.stateCode === "IN-32") {
                aliasEntries.push({
                  id: `cw-state:${sc.stateCode}`,
                  kind: "region",
                  title: sc.officialName,
                  subtitle: `Renamed from ${sc.legacyName} (${sc.effectiveDate.slice(0, 4)})`,
                  keywords: [fold(sc.officialName), fold(sc.legacyName)],
                  targetStateCode: sc.stateCode,
                  targetStateName: sc.officialName
                });
              }
            }
            baseEntries = [...baseEntries, ...aliasEntries];
          }
          setEntries(baseEntries);
        }
      } finally {
        setLoading(false);
      }
    }
    const shardsToLoad = activeDomain
      ? [activeDomain]
      : Array.from(new Set(plugins.map((p) => p.domain)));
    const pending = shardsToLoad.filter((d) => !loadedShardsRef.current.has(d));
    if (pending.length > 0) {
      const settled = await Promise.allSettled(
        pending.map(async (domain) => {
          const shardRes = await fetch(`/data/search/${domain}.json`);
          if (!shardRes.ok) {
            throw new Error(`Shard fetch failed: ${domain}`);
          }
          // Only mark shard loaded after a successful response so failures can retry
          loadedShardsRef.current.add(domain);
          return (await shardRes.json()) as SearchIndexEntry[];
        })
      );
      const merged: SearchIndexEntry[] = [];
      for (const r of settled) {
        if (r.status === "fulfilled" && r.value.length > 0) {
          merged.push(...r.value);
        }
      }
      if (merged.length > 0) {
        setEntries((prev) => [...(prev ?? []), ...merged]);
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      } else if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entries, loading]);

  const { statesList, domainMap } = useMemo(() => {
    const sMap = new Map<string, { stateCode: string; stateName: string; folded: string }>();
    if (entries) {
      for (const e of entries) {
        if (e.kind !== "region" || !e.targetRegionId) continue;
        const sc = e.targetRegionId.slice(0, 5);
        const stateName = e.subtitle.split(" · ")[0]?.trim();
        if (sc && stateName && !sMap.has(sc)) {
          sMap.set(sc, { stateCode: sc, stateName, folded: fold(stateName) });
        }
      }
    }
    const dMap = new Map<string, PluginManifest & { dataUrl: string }>();
    for (const p of plugins) {
      // Keep latest plugin per domain as default target
      dMap.set(p.domain, p);
    }
    return { statesList: Array.from(sMap.values()), domainMap: dMap };
  }, [entries, plugins]);

  const results = useMemo(() => {
    if (!entries) return [];
    const q = fold(query);
    if (!q) return entries.slice(0, 8);

    const scopedResults: SearchIndexEntry[] = [];
    const relMatch = q.match(/^(.+?)\s+(?:in|of|from|across)\s+(.+)$/);
    if (relMatch) {
      const rawTopic = relMatch[1].trim();
      const topicPart = rawTopic
        .replace(/^(?:what is|what to|what|which|where to|are there)\s+/i, "")
        .replace(/\s+(?:are there|is there)$/i, "")
        .trim();
      const placePart = relMatch[2].replace(/[?!.]+$/, "").trim();

      const matchedPlugins: Array<PluginManifest & { dataUrl: string }> = [];
      for (const [domain, plugin] of domainMap.entries()) {
        const syns = DOMAIN_SYNONYMS[domain] ?? [];
        const pName = fold(plugin.name);
        const pKeywords = (plugin.keywords ?? []).map(fold);
        if (
          domain === topicPart ||
          pName.includes(topicPart) ||
          syns.some((s) => topicPart.includes(s) || s.includes(topicPart)) ||
          pKeywords.some((k) => k === topicPart || topicPart.includes(k))
        ) {
          matchedPlugins.push(plugin);
        }
      }

      if (topicPart === "famous" && matchedPlugins.length <= 1) {
        for (const d of ["landmarks", "art-forms"]) {
          const extra = domainMap.get(d);
          if (extra && !matchedPlugins.some((p) => p.id === extra.id)) {
            matchedPlugins.push(extra);
          }
        }
      }

      if (matchedPlugins.length > 0 && placePart.length >= 2) {
        for (const matchedPlugin of matchedPlugins) {
          for (const st of statesList) {
            if (st.folded.includes(placePart) || placePart.includes(st.folded)) {
              scopedResults.push({
                id: `scope:${matchedPlugin.id}:${st.stateCode}`,
                kind: "theme-record",
                title: `${matchedPlugin.domain === "polities" ? "Polities" : matchedPlugin.name} in ${st.stateName}`,
                subtitle: `Filter map & stories to ${st.stateName} (${st.stateCode})`,
                keywords: [topicPart, st.folded],
                targetPluginId: matchedPlugin.id,
                targetStateCode: st.stateCode,
                targetStateName: st.stateName
              });
            }
          }
          for (const e of entries) {
            if (
              e.kind === "region" &&
              (fold(e.title).includes(placePart) || e.keywords.some((k) => fold(k) === placePart))
            ) {
              scopedResults.push({
                id: `scope-dist:${matchedPlugin.id}:${e.targetRegionId}`,
                kind: "theme-record",
                title: `${matchedPlugin.name} in ${e.title}`,
                subtitle: e.subtitle,
                keywords: [topicPart, fold(e.title)],
                targetPluginId: matchedPlugin.id,
                targetRegionId: e.targetRegionId
              });
              if (scopedResults.length >= 8) break;
            }
          }
          if (scopedResults.length >= 8) break;
        }
      }
    }

    const scored: Array<{ entry: SearchIndexEntry; score: number }> = [];
    for (const entry of entries) {
      const titleFold = fold(entry.title);
      let score = 0;
      if (titleFold === q) score = 100;
      else if (titleFold.startsWith(q)) score = 80;
      else if (titleFold.includes(q)) score = 50;
      else if (entry.keywords.some((k) => k.includes(q))) score = 40;
      else if (fold(entry.subtitle).includes(q)) score = 20;

      if (score > 0) scored.push({ entry, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return [...scopedResults.slice(0, 4), ...scored.slice(0, 10).map((s) => s.entry)].slice(0, 12);
  }, [entries, query, statesList, domainMap]);

  const handleSelect = (entry: SearchIndexEntry) => {
    onSelectEntry(entry);
    dialogRef.current?.close();
    setQuery("");
  };

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Open unified search"
        className="pointer-events-auto flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs text-secondary hover:bg-subtle"
      >
        <span className="truncate">Search districts, art, polities…</span>
        <kbd className="hidden rounded border border-[var(--border-subtle)] bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline">
          ⌘K
        </kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Unified Search"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="m-auto w-[92vw] max-w-lg rounded-xl border border-[var(--border-subtle)] bg-surface p-0 text-primary shadow-2xl backdrop:bg-[var(--bg-scrim)]"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] p-3">
          <input
            ref={inputRef}
            type="search"
            aria-label="Search districts, themes, polities, or queries"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && results[activeIdx]) {
                e.preventDefault();
                handleSelect(results[activeIdx]);
              }
            }}
            placeholder="Type a district, art form, polity, or year…"
            className="min-h-11 w-full bg-transparent text-sm text-primary placeholder:text-muted focus-visible:outline-none"
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 min-w-11 rounded-lg px-2 text-xs text-muted hover:bg-subtle hover:text-primary"
          >
            Esc
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {loading && <p className="p-3 text-xs text-muted">Loading search index…</p>}
          {!loading && results.length === 0 && (
            <p className="p-3 text-xs text-muted">No matching regions, layers, or polities found.</p>
          )}
          <ul role="listbox" aria-label="Search results" className="space-y-1">
            {results.map((entry, idx) => (
              <li key={entry.id} role="option" aria-selected={idx === activeIdx}>
                <button
                  type="button"
                  onClick={() => handleSelect(entry)}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs ${
                    idx === activeIdx ? "bg-subtle text-primary" : "text-secondary hover:bg-subtle/60"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-primary">{entry.title}</p>
                    <p className="truncate text-muted">{entry.subtitle}</p>
                  </div>
                  <span className="shrink-0 rounded bg-elevated px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                    {entry.kind}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
