import { useEffect, useState } from "react";
import type { StoryInfographic } from "../../types/plugin";
import { AudioListenBar } from "../AudioListenBar";

interface StoryInfographicCardProps {
  storyIds: string[];
  regionKey: string;
}

export function StoryInfographicCard({ storyIds, regionKey }: StoryInfographicCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [story, setStory] = useState<StoryInfographic | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setExpanded(false);
    setStory(null);
    setError(null);
  }, [regionKey]);

  const loadStory = async () => {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    if (story || storyIds.length === 0) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/data/stories/${encodeURIComponent(storyIds[0])}.json`);
      if (!res.ok) throw new Error("Story unavailable");
      const data = (await res.json()) as StoryInfographic;
      setStory(data);
    } catch {
      setError("Could not load story infographic.");
    } finally {
      setLoading(false);
    }
  };

  if (storyIds.length === 0) return null;

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
      <button
        type="button"
        onClick={loadStory}
        aria-expanded={expanded}
        className="flex min-h-11 w-full items-center justify-between text-left text-xs font-semibold text-accent hover:underline"
      >
        <span>{expanded ? "Hide Story & Infographic" : "Read Story & Infographic →"}</span>
        <span className="font-mono text-[11px] text-muted">{storyIds.length}</span>
      </button>

      {expanded && loading && (
        <p className="text-xs text-muted" aria-busy="true">
          Loading infographic…
        </p>
      )}
      {expanded && error && <p className="text-xs text-muted">{error}</p>}

      {expanded && story && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-base font-semibold text-primary">{story.title}</h4>
            <span className="rounded bg-subtle px-2 py-0.5 font-mono text-[10px] uppercase text-evergreen">
              {story.narrativeKind}
            </span>
          </div>

          <AudioListenBar
            defaultLocale={story.audio?.defaultLocale ?? "en-IN"}
            tracks={
              story.audio && story.audio.tracks.length > 0
                ? story.audio.tracks
                : [
                    {
                      locale: "en-IN",
                      languageLabel: "English (India)",
                      inlineText: `${story.title}. ${story.timelineSteps
                        .map((s) => `${s.eraLabel}: ${s.title}. ${s.summary}`)
                        .join(" ")}`
                    }
                  ]
            }
            regionKey={story.storyId}
          />

          {story.keyFacts.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {story.keyFacts.map((kf) => (
                <div key={kf.label} className="rounded-md bg-surface p-2 text-xs">
                  <p className="text-[11px] text-muted">{kf.label}</p>
                  <p className="font-semibold text-primary">{kf.value}</p>
                </div>
              ))}
            </div>
          )}

          {story.timelineSteps.length > 0 && (
            <ol className="space-y-2 border-l-2 border-[var(--accent-primary)] pl-3">
              {story.timelineSteps.map((step, idx) => (
                <li key={`${step.eraLabel}-${idx}`} className="text-xs">
                  <span className="font-mono text-[11px] font-semibold text-accent">
                    {step.eraLabel}
                  </span>
                  <p className="font-medium text-primary">{step.title}</p>
                  <p className="text-secondary">{step.summary}</p>
                </li>
              ))}
            </ol>
          )}

          {story.folkloreCallout && (
            <div className="rounded-lg border border-[var(--border-strong)] bg-surface p-2.5 text-xs">
              <p className="font-semibold text-accent">{story.folkloreCallout.label}</p>
              <p className="mt-1 leading-relaxed text-secondary">{story.folkloreCallout.summary}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
