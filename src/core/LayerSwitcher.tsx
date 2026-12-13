import type { PluginManifest } from "../types/plugin";

interface LayerSwitcherProps {
  plugins: Array<PluginManifest & { dataUrl: string }>;
  activePluginId: string | null;
  onSelectPlugin: (pluginId: string | null) => void;
}

export function LayerSwitcher({
  plugins,
  activePluginId,
  onSelectPlugin
}: LayerSwitcherProps) {
  const activePlugin = plugins.find((p) => p.id === activePluginId) ?? null;

  // Group time-series polities into a single layer entry (TimelineScrubber handles year selection)
  const evergreen = plugins.filter((p) => p.temporalMode === "evergreen");
  const timeSeriesByDomain = new Map<string, PluginManifest & { dataUrl: string }>();
  for (const p of plugins) {
    if (p.temporalMode === "time-series") {
      // Keep the latest year per domain as the default entry
      timeSeriesByDomain.set(p.domain, p);
    }
  }
  const timeSeries = Array.from(timeSeriesByDomain.values());

  // If a polity year is active, keep the polities option selected in the dropdown
  const selectValue =
    activePlugin && activePlugin.temporalMode === "time-series"
      ? timeSeriesByDomain.get(activePlugin.domain)?.id ?? activePluginId ?? ""
      : activePluginId ?? "";

  return (
    <div className="pointer-events-auto flex items-center gap-2">
      <label htmlFor="layer-select" className="sr-only">
        Select dataset layer
      </label>
      <select
        id="layer-select"
        value={selectValue}
        onChange={(e) => onSelectPlugin(e.target.value || null)}
        className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 py-2 text-xs font-medium text-primary focus:outline-2 focus:outline-[var(--focus-ring)]"
      >
        <option value="">Blank Canvas (India Today)</option>
        {evergreen.length > 0 && (
          <optgroup label="Evergreen Layers">
            {evergreen.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </optgroup>
        )}
        {timeSeries.length > 0 && (
          <optgroup label="Time-Series Layers">
            {timeSeries.map((p) => (
              <option key={p.id} value={p.id}>
                {p.domain === "polities"
                  ? "Polities & States (1947–2026)"
                  : `${p.name}${p.year ? ` (${p.year})` : ""}`}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}
