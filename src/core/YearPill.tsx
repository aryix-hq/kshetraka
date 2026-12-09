import type { PluginManifest } from "../types/plugin";

interface YearPillProps {
  activeManifest: PluginManifest | null;
  availableTimeSeries: Array<PluginManifest & { dataUrl: string }>;
  onSelectYearPlugin: (pluginId: string) => void;
}

export function YearPill({
  activeManifest,
  availableTimeSeries,
  onSelectYearPlugin
}: YearPillProps) {
  // Conditional Year UI: hidden on blank canvas and when an evergreen layer is active
  if (!activeManifest || activeManifest.temporalMode !== "time-series") {
    return null;
  }

  const sameDomain = availableTimeSeries
    .filter((p) => p.domain === activeManifest.domain && p.year !== undefined)
    .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));

  const currentIdx = sameDomain.findIndex((p) => p.id === activeManifest.id);
  const prev = currentIdx > 0 ? sameDomain[currentIdx - 1] : null;
  const next = currentIdx >= 0 && currentIdx < sameDomain.length - 1 ? sameDomain[currentIdx + 1] : null;

  return (
    <div
      role="region"
      aria-label="Time-Series Year Selector"
      className="pointer-events-auto z-30 flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-elevated/95 px-3 py-1 shadow-lg"
    >
      <button
        type="button"
        disabled={!prev}
        onClick={() => prev && onSelectYearPlugin(prev.id)}
        aria-label="Previous year snapshot"
        className="flex h-11 w-11 items-center justify-center rounded-full text-sm text-primary hover:bg-subtle disabled:opacity-30"
      >
        ←
      </button>
      <div className="px-2 text-center">
        <span className="font-mono text-sm font-semibold text-accent">
          {activeManifest.year}
        </span>
        {activeManifest.snapshotDate && (
          <span className="ml-2 hidden font-mono text-xs text-muted sm:inline">
            {activeManifest.snapshotDate}
          </span>
        )}
      </div>
      <button
        type="button"
        disabled={!next}
        onClick={() => next && onSelectYearPlugin(next.id)}
        aria-label="Next year snapshot"
        className="flex h-11 w-11 items-center justify-center rounded-full text-sm text-primary hover:bg-subtle disabled:opacity-30"
      >
        →
      </button>
    </div>
  );
}
