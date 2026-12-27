import { useEffect, useRef, useState } from "react";
import { resolveAudioUrl } from "./audioUrl";
import {
  getCulturalRecord,
  getTemporalSlices,
  isTemporalDataset,
  loadPluginDatasetIsolated,
  type LoadedDataset
} from "../plugins/loader";

import type {
  PluginManifest,
  RegionIndexEntry,
  SourceCitation,
  SourceWork
} from "../types/plugin";
import { AudioListenBar } from "./AudioListenBar";
import { CulturalDetailCard, TemporalPolityCard } from "./cards/CardRenderer";
import { StoryInfographicCard } from "./cards/StoryInfographicCard";

interface RegionDrawerProps {
  region: RegionIndexEntry | null;
  activeManifest: PluginManifest | null;
  dataset: LoadedDataset | null;
  allPlugins: Array<PluginManifest & { dataUrl: string }>;
  sourcesRegistry: Record<string, SourceWork>;
  onClose: () => void;
  onSelectPlugin: (pluginId: string) => void;
}

interface CrosswalkEntry {
  modernName: string;
  state: string;
  parentRegionId: string;
  parentName2011: string;
  change: string;
  year: number;
}

interface CrosswalkFile {
  districtCrosswalk: CrosswalkEntry[];
  stateChanges: Array<{
    stateCode: string;
    legacyName: string;
    officialName: string;
    effectiveDate: string;
  }>;
}

interface NotesIndexEntry {
  pluginId: string;
  regionId: string;
  slug: string;
  title: string;
  url: string;
}

let notesIndexCache: NotesIndexEntry[] | null = null;
let notesIndexPromise: Promise<NotesIndexEntry[]> | null = null;

function loadNotesIndex(): Promise<NotesIndexEntry[]> {
  if (notesIndexCache) return Promise.resolve(notesIndexCache);
  if (!notesIndexPromise) {
    notesIndexPromise = fetch("/data/notes-index.json")
      .then((r) => (r.ok ? (r.json() as Promise<{ notes?: NotesIndexEntry[] }>) : { notes: [] }))
      .then((d) => {
        notesIndexCache = d.notes ?? [];
        return notesIndexCache;
      })
      .catch(() => []);
  }
  return notesIndexPromise;
}

let crosswalkCache: CrosswalkFile | null = null;
let crosswalkPromise: Promise<CrosswalkFile | null> | null = null;

function loadCrosswalk(): Promise<CrosswalkFile | null> {
  if (crosswalkCache) return Promise.resolve(crosswalkCache);
  if (!crosswalkPromise) {
    crosswalkPromise = fetch("/data/district-crosswalk.json")
      .then((r) => (r.ok ? (r.json() as Promise<CrosswalkFile>) : null))
      .then((data) => {
        crosswalkCache = data;
        return data;
      })
      .catch(() => null);
  }
  return crosswalkPromise;
}

export function RegionDrawer({
  region,
  activeManifest,
  dataset,
  allPlugins,
  sourcesRegistry,
  onClose,
  onSelectPlugin
}: RegionDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [polityTimeline, setPolityTimeline] = useState<
    Array<{ pluginId: string; year: number; entity: string }>
  >([]);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("kshetraka-saved-regions");
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [crosswalk, setCrosswalk] = useState<CrosswalkFile | null>(crosswalkCache);
  const [notesIndex, setNotesIndex] = useState<NotesIndexEntry[] | null>(notesIndexCache);

  useEffect(() => {
    if (!region || notesIndex) return;
    let cancelled = false;
    loadNotesIndex().then((list) => {
      if (!cancelled) setNotesIndex(list);
    });
    return () => {
      cancelled = true;
    };
  }, [region?.regionId, notesIndex]);

  useEffect(() => {
    if (!region || crosswalk) return;
    let cancelled = false;
    loadCrosswalk().then((data) => {
      if (!cancelled && data) setCrosswalk(data);
    });
    return () => {
      cancelled = true;
    };
  }, [region?.regionId, crosswalk]);

  useEffect(() => {
    if (region) {
      if (!previousFocusRef.current && document.activeElement instanceof HTMLElement) {
        previousFocusRef.current = document.activeElement;
      }
      closeBtnRef.current?.focus();
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [region?.regionId]);

  useEffect(() => {
    if (!region || activeManifest?.domain !== "polities") {
      setPolityTimeline([]);
      setTimelineLoading(false);
      return;
    }
    let cancelled = false;
    setTimelineLoading(true);
    const milestones = allPlugins
      .filter((p) => p.domain === "polities" && p.year)
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

    Promise.allSettled(
      milestones.map(async (p) => {
        const ds = await loadPluginDatasetIsolated(p.id, p.dataUrl);
        if (!ds || !isTemporalDataset(ds)) return null;
        const slices = getTemporalSlices(ds, region.regionId, region.stateCode);
        const top = slices?.[0];
        return top ? { pluginId: p.id, year: p.year!, entity: top.rulingEntity } : null;
      })
    ).then((results) => {
      if (cancelled) return;
      const items: Array<{ pluginId: string; year: number; entity: string }> = [];
      for (const r of results) {
        if (r.status === "fulfilled" && r.value) {
          const prev = items[items.length - 1];
          if (!prev || prev.entity !== r.value.entity || r.value.year === 2026) {
            items.push(r.value);
          }
        }
      }
      setPolityTimeline(items);
      setTimelineLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [region?.regionId, region?.stateCode, activeManifest?.domain, allPlugins]);

  const toggleSaved = (regionId: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(regionId) ? prev.filter((id) => id !== regionId) : [...prev, regionId];
      try {
        localStorage.setItem("kshetraka-saved-regions", JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && region) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [region, onClose]);

  if (!region) return null;

  const temporalSlices =
    dataset && isTemporalDataset(dataset)
      ? getTemporalSlices(dataset, region.regionId, region.stateCode)
      : null;
  const culturalRecord =
    dataset && !isTemporalDataset(dataset)
      ? getCulturalRecord(dataset, region.regionId, region.stateCode)
      : null;

  const citations: SourceCitation[] =
    temporalSlices?.[0]?.sources ?? culturalRecord?.sources ?? activeManifest?.sources ?? [];
  const storyIds: string[] =
    temporalSlices?.flatMap((s) => s.storyIds ?? []) ?? culturalRecord?.storyIds ?? [];

  const inlineNarration =
    dataset && isTemporalDataset(dataset) && temporalSlices?.[0]
      ? `${region.name}, ${region.stateName}. ${
          dataset.polities[temporalSlices[0].polityId]?.name ?? temporalSlices[0].polityId
        }. ${temporalSlices[0].rulingEntity}. ${temporalSlices[0].transitionNote ?? ""}`
      : culturalRecord
        ? `${region.name}, ${region.stateName}. ${culturalRecord.summary}`
        : null;

  const isDisputed =
    temporalSlices?.some((s) => s.sovereigntyStatus === "disputed") ||
    citations.some((c) => c.confidence === "disputed");

  const confidenceLabel = isDisputed
    ? "Disputed / Transitional"
    : citations.some((c) => c.confidence === "medium")
      ? "Medium Confidence"
      : "High Confidence";

  const reviewStatus =
    temporalSlices?.[0]?.reviewStatus ?? culturalRecord?.reviewStatus ?? activeManifest?.reviewStatus;
  const reviewLabel =
    reviewStatus === "expert-reviewed"
      ? "Expert Reviewed"
      : reviewStatus === "community"
        ? "Community Submitted"
        : reviewStatus === "curated"
          ? "Curated"
          : null;
  const editorialNote =
    temporalSlices?.find((s) => s.editorialNote)?.editorialNote ??
    culturalRecord?.editorialNote ??
    activeManifest?.editorialNote ??
    null;
  const isArchivalBoundaryApprox = Boolean(
    activeManifest?.year &&
      ((activeManifest.domain === "polities" && activeManifest.year < 1947) ||
        ((activeManifest.domain === "centre-elections" || activeManifest.domain === "state-elections") &&
          activeManifest.year < 2008))
  );

  const copyLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("region", region.regionId);
    if (activeManifest) url.searchParams.set("theme", activeManifest.id);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const issueUrl = `https://github.com/aryix-hq/kshetraka/issues/new?template=data-correction.yml&title=${encodeURIComponent(
    `[Data]: ${region.name} (${region.regionId})`
  )}`;

  return (
    <aside
      aria-label={`Details for ${region.name}`}
      className="pointer-events-auto fixed right-0 bottom-0 left-0 z-40 flex max-h-[65dvh] flex-col rounded-t-2xl border border-[var(--border-subtle)] bg-surface p-4 shadow-2xl md:top-20 md:right-4 md:bottom-12 md:left-auto md:max-h-none md:w-80 md:rounded-xl lg:w-96"
    >
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-primary">
            {region.name}
          </h2>
          <p className="mt-0.5 text-xs text-secondary">
            {region.stateName} ·{" "}
            <span className="font-mono text-muted">{region.regionId}</span> ·{" "}
            <span className="font-mono text-muted">
              {(region.areaSqKm > 500_000_000
                ? Math.max(1, Math.round(510_064_472 - region.areaSqKm))
                : region.areaSqKm
              ).toLocaleString()}{" "}
              km²
            </span>
          </p>
          {(() => {
            const matches = crosswalk?.districtCrosswalk.filter(
              (c) => c.parentRegionId === region.regionId
            ) ?? [];
            const stateRename = crosswalk?.stateChanges.find(
              (s) => s.stateCode === region.stateCode
            );
            if (matches.length === 0 && !stateRename) return null;
            return (
              <p className="mt-1.5 inline-block rounded bg-subtle px-2 py-0.5 text-[11px] text-secondary">
                {stateRename ? `${stateRename.officialName} (formerly ${stateRename.legacyName}, ${stateRename.effectiveDate.slice(0, 4)})` : ""}
                {stateRename && matches.length > 0 ? " · " : ""}
                {matches.length > 0
                  ? `Post-2011: ${matches.map((m) => `${m.modernName} (${m.change}, ${m.year})`).join(", ")}`
                  : ""}
              </p>
            );
          })()}
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close region drawer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-elevated text-sm text-primary hover:bg-subtle"
        >
          ✕
        </button>
      </div>

      <div className="mt-3 flex-1 space-y-4 overflow-y-auto pr-1">
        {dataset && (
          <div className="flex flex-wrap items-center gap-2">
            {(isDisputed || confidenceLabel === "Medium Confidence") && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isDisputed
                    ? "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]"
                    : "bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
                }`}
              >
                {confidenceLabel}
              </span>
            )}
            {reviewLabel && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  reviewStatus === "expert-reviewed"
                    ? "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]"
                    : reviewStatus === "community"
                      ? "bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
                      : "border border-[var(--border-strong)] bg-elevated text-secondary"
                }`}
              >
                {reviewLabel}
              </span>
            )}
            {!isTemporalDataset(dataset) && culturalRecord && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  dataset.records[region.regionId]
                    ? "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]"
                    : "bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
                }`}
              >
                {dataset.records[region.regionId] ? "District Record" : "State Overview · District data needed"}
              </span>
            )}
            {(() => {
              const matchedNote = activeManifest
                ? notesIndex?.find(
                    (n) => n.pluginId === activeManifest.id && n.regionId === region.regionId
                  )
                : null;
              if (!matchedNote) return null;
              return (
                <a
                  href={matchedNote.url}
                  className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-full border border-[var(--accent-primary)]/60 bg-elevated px-3 py-0.5 text-[11px] font-semibold text-accent transition hover:bg-subtle"
                >
                  Read Study Notes / PDF →
                </a>
              );
            })()}
          </div>
        )}

        {(editorialNote || isArchivalBoundaryApprox) && (
          <div className="space-y-1 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 py-2 text-xs text-secondary">
            {isArchivalBoundaryApprox && (
              <p>
                <strong className="text-primary">Historical Approximation:</strong>{" "}
                {activeManifest?.domain === "polities"
                  ? `Pre-1947 polity snapshot (${activeManifest.year}) displayed on modern district polygons for archival reference only.`
                  : `Pre-2008 election snapshot (${activeManifest?.year}) mapped against modern constituency/district boundaries.`}
              </p>
            )}
            {editorialNote && (
              <p>
                <strong className="text-primary">Editorial Note:</strong> {editorialNote}
              </p>
            )}
          </div>
        )}

        {!dataset && (
          <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
            <p className="text-sm font-medium text-primary">
              Blank Canvas — District Overview
            </p>
            <p className="text-xs text-secondary">
              Select a dataset below to explore historical, cultural, or geological records for{" "}
              <strong>{region.name}</strong>.
            </p>
            <div className="flex flex-wrap gap-2">
              {Array.from(
                allPlugins.reduce((acc, p) => acc.set(p.domain, p), new Map<string, (typeof allPlugins)[number]>()).values()
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPlugin(p.id)}
                  className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-subtle px-3 py-1.5 text-xs font-medium text-primary hover:border-[var(--accent-primary)]"
                >
                  {p.domain === "polities" ? "Polities & States (1947–2026)" : p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {inlineNarration && (
          <AudioListenBar
            defaultLocale="en-IN"
            regionKey={`${region.regionId}:${activeManifest?.id ?? "base"}`}
            tracks={[
              {
                locale: "en-IN",
                languageLabel: "English (India)",
                audioUrl: activeManifest
                  ? activeManifest.domain === "polities" || activeManifest.domain === "centre-elections"
                    ? resolveAudioUrl(activeManifest.id)
                    : resolveAudioUrl(
                        `stop-${activeManifest.domain}-${region.regionId}`,
                        activeManifest.domain === "state-elections"
                          ? activeManifest.id
                          : `state-${activeManifest.domain}-${region.stateCode}`
                      )
                  : undefined,
                inlineText: inlineNarration
              }
            ]}
          />
        )}

        {dataset && isTemporalDataset(dataset) && temporalSlices && (
          <TemporalPolityCard dataset={dataset} slices={temporalSlices} />
        )}

        {activeManifest?.domain === "polities" && timelineLoading && (
          <div
            aria-live="polite"
            className="animate-pulse rounded-lg border border-[var(--border-subtle)] bg-elevated p-3 text-xs text-muted"
          >
            Loading Constitutional Timeline (1947 → 2026)...
          </div>
        )}

        {activeManifest?.domain === "polities" && !timelineLoading && polityTimeline.length > 0 && (
          <section
            aria-label="District Constitutional Timeline"
            className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-elevated p-3"
          >
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
              Constitutional Timeline (1947 → 2026)
            </p>
            <ol className="space-y-1.5 text-xs">
              {polityTimeline.map((item) => {
                const isCurrent = activeManifest.id === item.pluginId;
                return (
                  <li key={item.pluginId} className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectPlugin(item.pluginId)}
                      className={`min-h-11 shrink-0 rounded px-2 font-mono text-xs font-semibold transition ${
                        isCurrent
                          ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                          : "bg-surface text-accent hover:bg-subtle"
                      }`}
                    >
                      {item.year}
                    </button>
                    <span className="flex-1 pt-2.5 text-right text-secondary">{item.entity}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {dataset && !isTemporalDataset(dataset) && culturalRecord && (
          <CulturalDetailCard dataset={dataset} record={culturalRecord} />
        )}

        {dataset && !temporalSlices && !culturalRecord && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3 text-xs text-secondary">
            No record mapped yet for <strong>{region.name}</strong> in{" "}
            <strong>{activeManifest?.name}</strong>.
          </div>
        )}

        {storyIds.length > 0 && (
          <StoryInfographicCard storyIds={storyIds} regionKey={region.regionId} />
        )}

        {citations.length > 0 && (
          <details open={isDisputed} className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
            <summary className="cursor-pointer text-xs font-semibold text-primary">
              Sources &amp; Citations ({citations.length})
              {activeManifest?.lastVerifiedAt && (
                <span className="ml-2 font-mono text-[10px] font-normal text-muted">
                  · Verified {activeManifest.lastVerifiedAt}
                </span>
              )}
            </summary>
            <ul className="mt-2 space-y-2 text-xs text-secondary">
              {citations.map((c, idx) => {
                const work = sourcesRegistry[c.sourceId];
                return (
                  <li key={`${c.sourceId}-${idx}`} className="border-t border-[var(--border-subtle)] pt-2">
                    <p className="font-medium text-primary">{work?.title ?? c.sourceId}</p>
                    {work?.author && <p className="text-muted">{work.author}</p>}
                    {c.pageOrSection && <p className="font-mono text-[11px] text-muted">{c.pageOrSection}</p>}
                    {c.note && <p className="mt-1 text-secondary">{c.note}</p>}
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => toggleSaved(region.regionId)}
          aria-pressed={savedIds.includes(region.regionId)}
          className="flex min-h-10 items-center justify-center whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-elevated px-2.5 text-xs font-medium text-primary hover:bg-subtle"
        >
          {savedIds.includes(region.regionId) ? "★ Saved" : "☆ Save"}
        </button>
        <button
          type="button"
          onClick={copyLink}
          className="flex min-h-10 items-center justify-center whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-elevated px-2.5 text-xs font-medium text-primary hover:bg-subtle"
        >
          {copied ? "Copied ✓" : "Copy Link"}
        </button>
        <a
          href={issueUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-10 items-center justify-center whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-elevated px-2.5 text-xs font-medium text-accent hover:border-[var(--accent-primary)] hover:bg-subtle"
        >
          Correct Data
        </a>
      </div>
    </aside>
  );
}
