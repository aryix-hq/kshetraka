import { useEffect, useState } from "react";
import type { RegionsIndexFile } from "../types/plugin";

interface FeaturedStory {
  id: string;
  pluginId: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  openStory: boolean;
}

const FEATURED_STORIES: FeaturedStory[] = [
  {
    id: "food",
    pluginId: "food",
    eyebrow: "CULINARY HERITAGE",
    title: "Flavours of India",
    subtitle: "101 districts · GI dishes & regional kitchens",
    openStory: true
  },
  {
    id: "landmarks",
    pluginId: "landmarks",
    eyebrow: "ARCHITECTURAL ATLAS",
    title: "Iconic Landmarks",
    subtitle: "75 districts · forts, stepwells & sacred monuments",
    openStory: true
  },
  {
    id: "polities",
    pluginId: "polities-1947",
    eyebrow: "CONSTITUTIONAL TIMELINE",
    title: "India 300 CE → 2026",
    subtitle: "20 snapshots · classical kingdoms to modern federation",
    openStory: true
  },
  {
    id: "elections",
    pluginId: "centre-elections-2024",
    eyebrow: "DEMOCRACY EXPLORER",
    title: "Lok Sabha 2024",
    subtitle: "543 constituencies · ECI results & seat history",
    openStory: false
  }
];

const CITY_JUMPS = [
  { label: "New Delhi", regionId: "IN-07-094" },
  { label: "Mumbai", regionId: "IN-27-519" },
  { label: "Bengaluru", regionId: "IN-29-572" },
  { label: "Chennai", regionId: "IN-33-603" },
  { label: "Kolkata", regionId: "IN-19-342" },
  { label: "Hyderabad", regionId: "IN-28-536" },
  { label: "Jaipur", regionId: "IN-08-110" },
  { label: "Patna", regionId: "IN-10-229" }
];

interface ExploreRailProps {
  pluginCount: number;
  regionsIndex: RegionsIndexFile | null;
  onSelectPlugin: (pluginId: string, openStory?: boolean) => void;
  onJumpRegion: (regionId: string) => void;
  onOpenQuiz: () => void;
  onSurpriseMe: () => void;
}

export function ExploreRail({
  pluginCount,
  regionsIndex,
  onSelectPlugin,
  onJumpRegion,
  onOpenQuiz,
  onSurpriseMe
}: ExploreRailProps) {
  const [tab, setTab] = useState<"explore" | "saved">("explore");
  const [slideIdx, setSlideIdx] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const syncLocal = () => {
      try {
        const raw = localStorage.getItem("kshetraka-saved-regions");
        setSavedIds(raw ? (JSON.parse(raw) as string[]) : []);
        setStreak(Number(localStorage.getItem("kshetraka-quiz-streak") || "0"));
      } catch {
        setSavedIds([]);
        setStreak(0);
      }
    };
    syncLocal();
    window.addEventListener("storage", syncLocal);
    return () => window.removeEventListener("storage", syncLocal);
  }, [tab]);

  const removeSaved = (id: string) => {
    const next = savedIds.filter((x) => x !== id);
    setSavedIds(next);
    try {
      localStorage.setItem("kshetraka-saved-regions", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const activeStory = FEATURED_STORIES[slideIdx];

  return (
    <aside
      aria-label="Explore India Atlas"
      className={`pointer-events-auto fixed right-3 bottom-12 left-3 z-20 flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-surface/95 shadow-xl transition-[max-height] md:top-20 md:right-auto md:bottom-14 md:left-4 md:max-h-none md:w-80 lg:w-96 ${
        mobileOpen ? "max-h-[68dvh]" : "max-h-14 md:max-h-none"
      }`}
    >
      {/* Mobile grab-handle toggle */}
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        aria-expanded={mobileOpen}
        className="flex min-h-14 w-full shrink-0 flex-col items-center justify-center gap-1 border-b border-[var(--border-subtle)] px-4 md:hidden"
      >
        <span aria-hidden="true" className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        <span className="text-xs font-semibold text-primary">
          {mobileOpen ? "Hide Explore Panel" : "Explore India · Stories & Quiz"}
        </span>
      </button>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Atlas panel tabs"
        className="grid shrink-0 grid-cols-2 border-b border-[var(--border-subtle)] px-2 pt-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "explore"}
          onClick={() => setTab("explore")}
          className={`min-h-11 border-b-2 text-xs font-semibold transition ${
            tab === "explore"
              ? "border-[var(--accent-primary)] text-primary"
              : "border-transparent text-muted hover:text-primary"
          }`}
        >
          Explore
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "saved"}
          onClick={() => setTab("saved")}
          className={`min-h-11 border-b-2 text-xs font-semibold transition ${
            tab === "saved"
              ? "border-[var(--accent-primary)] text-primary"
              : "border-transparent text-muted hover:text-primary"
          }`}
        >
          Saved{savedIds.length > 0 ? ` (${savedIds.length})` : ""}
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {tab === "explore" ? (
          <>
            {/* Featured Story Carousel */}
            <section aria-label="Featured atlas stories" className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  Featured Stories
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous featured story"
                    onClick={() =>
                      setSlideIdx((i) => (i - 1 + FEATURED_STORIES.length) % FEATURED_STORIES.length)
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-elevated text-xs text-secondary hover:text-primary"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next featured story"
                    onClick={() => setSlideIdx((i) => (i + 1) % FEATURED_STORIES.length)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-elevated text-xs text-secondary hover:text-primary"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-strong)] bg-elevated p-4">
                <p className="font-mono text-xs uppercase tracking-wider text-accent">
                  {activeStory.eyebrow}
                </p>
                <h3 className="mt-1 font-display text-lg font-semibold text-primary">
                  {activeStory.title}
                </h3>
                <p className="mt-0.5 text-xs text-secondary">{activeStory.subtitle}</p>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {FEATURED_STORIES.map((s, idx) => (
                      <span
                        key={s.id}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === slideIdx
                            ? "w-5 bg-[var(--accent-primary)]"
                            : "w-1.5 bg-[var(--border-strong)]"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPlugin(activeStory.pluginId, activeStory.openStory)}
                    className="min-h-11 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
                  >
                    Explore →
                  </button>
                </div>
              </div>
            </section>

            {/* Inline Daily Quiz Teaser */}
            <section
              aria-label="Daily India Atlas Quiz"
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-elevated p-3"
            >
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-accent">
                  Daily Quiz
                </p>
                <p className="text-xs font-semibold text-primary">
                  Test your India atlas IQ
                </p>
                <p className="text-xs text-muted">
                  5 questions · Streak: {streak}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenQuiz}
                className="min-h-11 shrink-0 rounded-lg border border-[var(--accent-primary)] bg-surface px-3.5 text-xs font-semibold text-accent hover:bg-subtle"
              >
                Play →
              </button>
            </section>

            {/* City Quick-Jump Chips */}
            <section aria-label="Quick-jump cities" className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  Jump to City
                </h2>
                <button
                  type="button"
                  onClick={onSurpriseMe}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Surprise me
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CITY_JUMPS.map((city) => (
                  <button
                    key={city.regionId}
                    type="button"
                    onClick={() => onJumpRegion(city.regionId)}
                    className="min-h-11 rounded-full border border-[var(--border-subtle)] bg-elevated px-3 text-xs font-medium text-secondary hover:border-[var(--accent-primary)] hover:text-primary"
                  >
                    {city.label}
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section aria-label="Kshetraka Passport and Saved Regions" className="space-y-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-elevated p-3">
              <p className="font-mono text-xs uppercase tracking-wider text-accent">
                Kshetraka Passport
              </p>
              <p className="mt-1 text-sm font-semibold text-primary">
                Daily Quiz Streak: {streak} {streak === 1 ? "day" : "days"}
              </p>
              <p className="text-xs text-muted">
                Saved locally in your browser — zero account required.
              </p>
            </div>

            {savedIds.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-center text-xs text-muted">
                No saved districts yet. Click any region on the map and tap <strong>Save</strong> to bookmark it here.
              </p>
            ) : (
              <ul className="space-y-2">
                {savedIds.map((rid) => {
                  const meta = regionsIndex?.regions[rid];
                  return (
                    <li
                      key={rid}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-elevated px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onJumpRegion(rid)}
                        className="min-h-11 flex-1 text-left"
                      >
                        <p className="text-xs font-semibold text-primary">
                          {meta?.name ?? rid}
                        </p>
                        <p className="text-xs text-muted">
                          {meta?.stateName ?? "India"} · {rid}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${meta?.name ?? rid}`}
                        onClick={() => removeSaved(rid)}
                        className="min-h-11 min-w-11 rounded-lg text-xs text-muted hover:bg-subtle hover:text-primary"
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>

      {/* Shortcuts Popover */}
      {showShortcuts && (
        <div className="shrink-0 border-t border-[var(--border-subtle)] bg-elevated px-4 py-2.5 text-xs text-secondary">
          <div className="grid grid-cols-2 gap-1.5">
            <span><kbd className="rounded border border-[var(--border-subtle)] bg-surface px-1 font-mono">⌘K</kbd> Search</span>
            <span><kbd className="rounded border border-[var(--border-subtle)] bg-surface px-1 font-mono">⌘J</kbd> Layers</span>
            <span><kbd className="rounded border border-[var(--border-subtle)] bg-surface px-1 font-mono">↑↓←→</kbd> Pan</span>
            <span><kbd className="rounded border border-[var(--border-subtle)] bg-surface px-1 font-mono">+/-</kbd> Zoom</span>
          </div>
        </div>
      )}

      {/* Status Footer */}
      <div className="flex shrink-0 items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2 text-xs text-muted">
        <span>{pluginCount} layers · 36 states/UTs</span>
        <button
          type="button"
          onClick={() => setShowShortcuts((v) => !v)}
          aria-expanded={showShortcuts}
          aria-label="Keyboard shortcuts"
          className="rounded border border-[var(--border-subtle)] bg-elevated px-2 py-0.5 font-mono text-xs text-secondary hover:text-primary"
        >
          ?
        </button>
      </div>
    </aside>
  );
}
