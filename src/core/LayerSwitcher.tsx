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
  const evergreen = plugins.filter((p) => p.temporalMode === "evergreen");
  const timeSeries = plugins.filter((p) => p.temporalMode === "time-series");

  return (
    <div className="pointer-events-auto flex items-center gap-2">
      <label htmlFor="layer-select" className="sr-only">
        Select dataset layer
      </label>
      <select
        id="layer-select"
        value={activePluginId ?? ""}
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
                {p.name} {p.year ? `(${p.year})` : ""}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}
