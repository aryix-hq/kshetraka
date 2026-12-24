import { useState } from "react";

interface LegendItem {
  id: string;
  label: string;
  color: string;
  category?: string;
}

interface DynamicLegendProps {
  items: LegendItem[];
  activeFilterIds: Set<string>;
  onToggleFilter: (id: string) => void;
  onClearFilters: () => void;
  collapsed?: boolean;
  variant?: "panel" | "pill";
}

export function DynamicLegend({
  items,
  activeFilterIds,
  onToggleFilter,
  onClearFilters,
  collapsed = false,
  variant = "panel"
}: DynamicLegendProps) {
  const [isCollapsed, setIsCollapsed] = useState(collapsed);

  if (items.length === 0) return null;

  if (variant === "pill") {
    return (
      <aside
        aria-label="Map Legend"
        className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[var(--border-subtle)] bg-surface/95 px-2.5 py-1 shadow-lg"
      >
        {items.map((item) => {
          const isSelected = activeFilterIds.has(item.id);
          const isDimmed = activeFilterIds.size > 0 && !isSelected;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggleFilter(item.id)}
              aria-pressed={isSelected}
              className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition ${
                isSelected
                  ? "bg-subtle text-primary ring-1 ring-[var(--accent-primary)]"
                  : isDimmed
                    ? "text-muted opacity-55 hover:bg-subtle/60"
                    : "text-secondary hover:bg-subtle hover:text-primary"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-[var(--border-strong)]"
                style={{ backgroundColor: item.color }}
              />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
        {activeFilterIds.size > 0 && (
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-9 shrink-0 rounded-full px-2.5 text-xs font-semibold text-accent hover:bg-subtle"
          >
            Clear
          </button>
        )}
      </aside>
    );
  }

  const TIER_LABELS: Record<string, string> = {
    "part-a": "Part A States",
    "princely-integrated": "Part B / Princely States",
    "part-c": "Part C States",
    "part-d": "Part D / Territories",
    "union-territory": "Union Territories",
    state: "States",
    "foreign-enclave": "Foreign Enclaves",
    protectorate: "Protectorates",
    disputed: "Disputed / Special",
    "british-province": "British Provinces",
    "princely-state": "Princely States",
    empire: "Empires & Kingdoms"
  };

  const normalizeTier = (raw?: string): string => {
    if (!raw) return "other";
    const s = raw.toLowerCase().trim();
    if (s === "part a state" || s === "part-a") return "part-a";
    if (s === "part b state" || s === "princely-integrated" || s === "princely integrated") return "princely-integrated";
    if (s === "part c state" || s === "part-c") return "part-c";
    if (s === "part d territory" || s === "part-d") return "part-d";
    if (s === "union territory" || s === "union-territory") return "union-territory";
    if (s === "foreign enclave" || s === "foreign-enclave") return "foreign-enclave";
    if (s === "protectorate") return "protectorate";
    if (s === "state") return "state";
    return s;
  };

  const tierOrder = Object.keys(TIER_LABELS);
  const distinctCategories = new Set(items.map((i) => normalizeTier(i.category)).filter((k) => k !== "other"));
  const useGroupedTiers = distinctCategories.size >= 2 && items.length >= 8;

  const groupedItems = useGroupedTiers
    ? Array.from(
        items.reduce((acc, item) => {
          const key = normalizeTier(item.category);
          const list = acc.get(key) ?? [];
          list.push(item);
          acc.set(key, list);
          return acc;
        }, new Map<string, LegendItem[]>())
      ).sort(([a], [b]) => {
        const ia = tierOrder.indexOf(a);
        const ib = tierOrder.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
    : [["all", items] as [string, LegendItem[]]];

  const renderItem = (item: LegendItem) => {
    const isSelected = activeFilterIds.has(item.id);
    const isDimmed = activeFilterIds.size > 0 && !isSelected;
    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => onToggleFilter(item.id)}
          aria-pressed={isSelected}
          className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left text-xs transition ${
            isSelected
              ? "bg-subtle font-semibold text-primary ring-1 ring-[var(--accent-primary)]"
              : isDimmed
                ? "text-muted opacity-60 hover:bg-subtle/60"
                : "text-secondary hover:bg-subtle"
          }`}
        >
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[var(--border-strong)]"
            style={{ backgroundColor: item.color }}
          />
          <span className="truncate">{item.label}</span>
        </button>
      </li>
    );
  };

  return (
    <aside
      aria-label="Map Legend"
      className="pointer-events-auto shrink-0 rounded-xl border border-[var(--border-subtle)] bg-surface/95 p-3 shadow-md"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsCollapsed((c) => !c)}
          aria-expanded={!isCollapsed}
          className="flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-secondary hover:text-primary"
        >
          <span>Legend ({items.length})</span>
          <span aria-hidden="true">{isCollapsed ? "▴" : "▾"}</span>
        </button>
        {activeFilterIds.size > 0 && (
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-11 px-2 text-xs font-medium text-accent hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {!isCollapsed && (
        <div className="relative mt-2">
          <div className="max-h-48 space-y-2.5 overflow-y-auto pr-1">
            {groupedItems.map(([key, group]) => (
              <section key={key} aria-label={TIER_LABELS[key] ?? "Legend items"}>
                {useGroupedTiers && (
                  <h3 className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
                    {TIER_LABELS[key] ?? key.replace(/-/g, " ")} ({group.length})
                  </h3>
                )}
                <ul className="space-y-1">{group.map(renderItem)}</ul>
              </section>
            ))}
          </div>
          {items.length > 5 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-5 bg-gradient-to-t from-surface to-transparent"
            />
          )}
        </div>
      )}
    </aside>
  );
}
