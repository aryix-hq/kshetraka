import { useEffect, useMemo, useRef, useState } from "react";
import { loadPluginDatasetIsolated } from "../plugins/loader";
import type { PluginManifest } from "../types/plugin";

interface TimelineScrubberProps {
  activeManifest: PluginManifest | null;
  availableTimeSeries: Array<PluginManifest & { dataUrl: string }>;
  onSelectYearPlugin: (pluginId: string) => void;
  comparePluginId?: string | null;
  onCompareChange?: (pluginId: string | null) => void;
}

export function TimelineScrubber({
  activeManifest,
  availableTimeSeries,
  onSelectYearPlugin,
  comparePluginId = null,
  onCompareChange
}: TimelineScrubberProps) {
  const [playing, setPlaying] = useState(false);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  const sameDomain = useMemo(() => {
    if (!activeManifest || activeManifest.temporalMode !== "time-series") return [];
    return availableTimeSeries
      .filter((p) => p.domain === activeManifest.domain && p.year !== undefined)
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
  }, [activeManifest, availableTimeSeries]);

  const currentIdx = activeManifest
    ? sameDomain.findIndex((p) => p.id === activeManifest.id)
    : -1;

  // Prefetch adjacent year snapshots for < 100 ms switching
  useEffect(() => {
    if (currentIdx < 0) return;
    const neighbors = [sameDomain[currentIdx - 1], sameDomain[currentIdx + 1]].filter(Boolean);
    for (const n of neighbors) {
      loadPluginDatasetIsolated(n.id, n.dataUrl).catch(() => {});
    }
  }, [currentIdx, sameDomain]);

  // Auto-advance when playing
  useEffect(() => {
    if (!playing || sameDomain.length < 2) return;
    const timer = setInterval(() => {
      const nextIdx = (currentIdx + 1) % sameDomain.length;
      onSelectYearPlugin(sameDomain[nextIdx].id);
    }, 2200);
    return () => clearInterval(timer);
  }, [playing, currentIdx, sameDomain, onSelectYearPlugin]);

  // Keep active year pill scrolled into view
  useEffect(() => {
    activeBtnRef.current?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [activeManifest?.id]);

  // Conditional Year UI: hidden on blank canvas and when an evergreen layer is active
  if (!activeManifest || activeManifest.temporalMode !== "time-series") {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Time-Series Timeline Scrubber"
      className="pointer-events-auto z-30 flex min-h-11 max-w-full items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-elevated/95 px-3 py-1 shadow-lg"
    >
      {sameDomain.length > 1 && (
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause timeline" : "Play timeline"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-accent hover:bg-subtle"
        >
          {playing ? "❚❚" : "▶"}
        </button>
      )}

      <div className="flex items-center gap-1 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sameDomain.map((p) => {
          const isActive = p.id === activeManifest.id;
          return (
            <button
              key={p.id}
              ref={isActive ? activeBtnRef : undefined}
              type="button"
              onClick={() => {
                setPlaying(false);
                onSelectYearPlugin(p.id);
              }}
              aria-current={isActive ? "step" : undefined}
              className={`min-h-11 shrink-0 rounded-full px-3 font-mono text-xs font-semibold transition ${
                isActive
                  ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                  : "text-secondary hover:bg-subtle hover:text-primary"
              }`}
            >
              {p.year}
            </button>
          );
        })}
      </div>

      {activeManifest.domain === "polities" && sameDomain.length > 1 && onCompareChange && (
        <div className="flex shrink-0 items-center gap-1 border-l border-[var(--border-subtle)] pl-2">
          <button
            type="button"
            aria-pressed={Boolean(comparePluginId)}
            onClick={() => {
              if (comparePluginId) {
                onCompareChange(null);
              } else {
                const fallback =
                  sameDomain.find((p) => p.year === 2026 && p.id !== activeManifest.id) ??
                  sameDomain.find((p) => p.year === 1947 && p.id !== activeManifest.id) ??
                  sameDomain.find((p) => p.id !== activeManifest.id);
                onCompareChange(fallback?.id ?? null);
              }
            }}
            className={`min-h-11 rounded-full px-3 text-xs font-semibold transition ${
              comparePluginId
                ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                : "text-accent hover:bg-subtle"
            }`}
          >
            {comparePluginId ? "Comparing" : "Compare"}
          </button>
          {comparePluginId && (
            <select
              aria-label="Compare era"
              value={comparePluginId}
              onChange={(e) => onCompareChange(e.target.value)}
              className="min-h-11 rounded-full border border-[var(--border-strong)] bg-surface px-2.5 font-mono text-xs font-semibold text-primary"
            >
              {sameDomain
                .filter((p) => p.id !== activeManifest.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    vs {p.year}
                  </option>
                ))}
            </select>
          )}
        </div>
      )}

      {activeManifest.snapshotDate && !comparePluginId && (
        <span className="hidden shrink-0 pr-2 font-mono text-[11px] text-muted md:inline">
          {activeManifest.snapshotDate}
        </span>
      )}
    </div>
  );
}
