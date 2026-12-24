import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { BRAND } from "../config/brand";
import { AUDIO_STOP_EVENT, notifyAudioStarted, resolveAudioUrl } from "./audioUrl";
import {
  CENTRE_ELECTIONS_CHRONICLES,
  COMPANION_LEDGERS,
  DOMAIN_STORIES,
  POLITIES_CHRONICLES,
  STATE_ELECTIONS_CHRONICLES,
  type TourStop
} from "../data/editorialStories";
import { isTemporalDataset, type LoadedDataset } from "../plugins/loader";
import type { PluginManifest, RegionsIndexFile } from "../types/plugin";


interface StoryRailProps {
  activeManifest: PluginManifest | null;
  dataset: LoadedDataset | null;
  regionsIndex: RegionsIndexFile | null;
  timeSeriesPlugins: Array<PluginManifest & { dataUrl: string }>;
  initialOpenStory?: boolean;
  stateScope?: { stateCode: string; stateName: string } | null;
  onClearStateScope?: () => void;
  mapCanvas: HTMLCanvasElement | null;
  onSelectPlugin: (pluginId: string) => void;
  onFocusRegion: (regionId: string) => void;
  onInspectRegion: (regionId: string) => void;
}

function chunkSentences(text: string): string[] {
  const raw = text.match(/[^.!?]+[.!?]?/g) ?? [text];
  const chunks: string[] = [];
  let buf = "";
  for (const part of raw) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if ((buf + " " + trimmed).trim().length <= 180) {
      buf = (buf + " " + trimmed).trim();
    } else {
      if (buf) chunks.push(buf);
      buf = trimmed;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function StoryRail({
  activeManifest,
  dataset,
  regionsIndex,
  timeSeriesPlugins,
  initialOpenStory = false,
  stateScope = null,
  onClearStateScope,
  mapCanvas,
  onSelectPlugin,
  onFocusRegion,
  onInspectRegion
}: StoryRailProps) {
  const [collapsed, setCollapsed] = useState(!initialOpenStory);
  const [tourActive, setTourActive] = useState(false);
  const [stopIdx, setStopIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5>(1);
  const [voiceSource, setVoiceSource] = useState<"studio" | "browser" | "unavailable">("studio");
  const [failedImgUrl, setFailedImgUrl] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const genIdRef = useRef(0);
  const watchdogRef = useRef<number | null>(null);
  const dwellRef = useRef<number | null>(null);
  const speakDelayRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const domainStory = activeManifest ? DOMAIN_STORIES[activeManifest.domain] : undefined;
  const chronicle =
    activeManifest?.domain === "polities" && activeManifest.year
      ? POLITIES_CHRONICLES[activeManifest.year]
      : activeManifest?.domain === "centre-elections" && activeManifest.year
        ? CENTRE_ELECTIONS_CHRONICLES[activeManifest.year]
        : activeManifest?.domain === "state-elections" && activeManifest.year
          ? STATE_ELECTIONS_CHRONICLES[activeManifest.year]
          : undefined;

  // Open StoryRail and reset stop index when a state scope is applied
  useEffect(() => {
    if (stateScope) {
      setCollapsed(false);
      setStopIdx(0);
    }
  }, [stateScope?.stateCode]);

  // Always show StoryRail automatically for election timelines so party-wise constituencies are immediately visible
  useEffect(() => {
    if (
      activeManifest?.domain === "centre-elections" ||
      activeManifest?.domain === "state-elections"
    ) {
      setCollapsed(false);
    }
  }, [activeManifest?.id]);

  // Merge curated tour stops with ALL district records in the active dataset (filtered by stateScope when active)
  const allTourStops = useMemo<TourStop[]>(() => {
    if (!domainStory) return [];
    const base = [...domainStory.tourStops];
    if (dataset && !isTemporalDataset(dataset)) {
      const seen = new Set(base.map((s) => s.regionId));
      for (const [rid, rec] of Object.entries(dataset.records)) {
        if (seen.has(rid)) continue;
        seen.add(rid);
        const reg = regionsIndex?.regions[rid];
        base.push({
          regionId: rid,
          title: reg ? `${reg.name}, ${reg.stateName}` : rid,
          story: rec.summary,
          narrationText: rec.summary
        });
      }
    }

    if (!stateScope) return base;

    const normScope = stateScope.stateCode === "IN-99" ? "IN-01" : stateScope.stateCode;
    const scoped = base.filter((s) => {
      const sc = regionsIndex?.regions[s.regionId]?.stateCode ?? s.regionId.slice(0, 5);
      return (sc === "IN-99" ? "IN-01" : sc) === normScope;
    });

    if (scoped.length > 0) return scoped;

    // Fallback: if no district records exist in this state yet, surface the stateDefault overview
    if (dataset && !isTemporalDataset(dataset) && dataset.stateDefaults?.[stateScope.stateCode]) {
      const sd = dataset.stateDefaults[stateScope.stateCode];
      const firstDist = regionsIndex
        ? Object.values(regionsIndex.regions).find((r) => r.stateCode === stateScope.stateCode)
        : undefined;
      if (firstDist) {
        return [
          {
            regionId: firstDist.regionId,
            title: `${stateScope.stateName} Overview`,
            story: sd.summary,
            narrationText: sd.summary
          }
        ];
      }
    }
    return scoped;
  }, [domainStory, dataset, regionsIndex, stateScope]);

  const stopSpeech = () => {
    genIdRef.current += 1;
    if (speakDelayRef.current !== null) {
      window.clearTimeout(speakDelayRef.current);
      speakDelayRef.current = null;
    }
    if (watchdogRef.current !== null) {
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (dwellRef.current !== null) {
      window.clearTimeout(dwellRef.current);
      dwellRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending)
    ) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  // Stop speech cleanly when dataset changes unless Narrated Tour is advancing
  useEffect(() => {
    if (!tourActive) {
      stopSpeech();
      setStopIdx(0);
    }
  }, [activeManifest?.id]);

  const speakText = (text: string, onDone?: () => void, audioKey?: string, fallbackKey?: string) => {
    const hadActiveSpeech =
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending);

    stopSpeech();
    notifyAudioStarted("story-rail");
    const myGen = genIdRef.current;

    const pregenUrl = resolveAudioUrl(audioKey, fallbackKey);
    if (pregenUrl) {
      const el = audioElRef.current ?? new Audio();
      audioElRef.current = el;
      el.src = pregenUrl;
      el.playbackRate = speed;
      setVoiceSource("studio");
      setSpeaking(true);
      el.onended = () => {
        if (genIdRef.current !== myGen) return;
        setSpeaking(false);
        onDone?.();
      };
      el.onerror = () => {
        if (genIdRef.current !== myGen) return;
        speakViaSpeechSynthesis(text, myGen, false, onDone);
      };
      el.play().catch((err: unknown) => {
        if (genIdRef.current !== myGen) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        speakViaSpeechSynthesis(text, myGen, false, onDone);
      });
      return;
    }

    speakViaSpeechSynthesis(text, myGen, hadActiveSpeech, onDone);
  };

  const speakViaSpeechSynthesis = (
    text: string,
    myGen: number,
    hadActiveSpeech: boolean,
    onDone?: () => void
  ) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) {
      setVoiceSource("unavailable");
      setSpeaking(false);
      onDone?.();
      return;
    }
    const chunks = chunkSentences(text);
    const wordCount = text.split(/\s+/).length;
    const maxMs = Math.max(12000, (wordCount * 650) / speed);

    setVoiceSource("browser");
    setSpeaking(true);
    watchdogRef.current = window.setTimeout(() => {
      if (genIdRef.current !== myGen) return;
      stopSpeech();
      onDone?.();
    }, maxMs);

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith("en-in")) ??
      voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
      null;

    const speakChunk = (idx: number) => {
      if (genIdRef.current !== myGen) return;
      if (idx >= chunks.length) {
        if (watchdogRef.current !== null) {
          window.clearTimeout(watchdogRef.current);
          watchdogRef.current = null;
        }
        setSpeaking(false);
        onDone?.();
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      utter.rate = speed;
      utter.lang = preferredVoice?.lang ?? "en-US";
      if (preferredVoice) utter.voice = preferredVoice;
      utter.onend = () => {
        if (genIdRef.current !== myGen) return;
        speakChunk(idx + 1);
      };
      utter.onerror = (ev) => {
        if (genIdRef.current !== myGen) return;
        if (ev.error === "interrupted" || ev.error === "canceled") return;
        stopSpeech();
        onDone?.();
      };
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utter);
    };

    // Chrome/Safari drop speak() if called synchronously right after cancel()
    speakDelayRef.current = window.setTimeout(() => {
      speakDelayRef.current = null;
      speakChunk(0);
    }, hadActiveSpeech ? 60 : 0);
  };

  // Drive Narrated Tour step progression for Time-Series (polities) or Evergreen tourStops
  useEffect(() => {
    if (!tourActive || !activeManifest) return;

    if (activeManifest.temporalMode === "time-series" && chronicle) {
      if (chronicle.focusRegionId) {
        onFocusRegion(chronicle.focusRegionId);
      }
      const sameDomain = timeSeriesPlugins
        .filter((p) => p.domain === activeManifest.domain)
        .sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
      const idx = sameDomain.findIndex((p) => p.id === activeManifest.id);

      speakText(
        chronicle.narrationText,
        () => {
          dwellRef.current = window.setTimeout(() => {
            if (idx >= 0 && idx + 1 < sameDomain.length) {
              onSelectPlugin(sameDomain[idx + 1].id);
            } else {
              setTourActive(false);
            }
          }, 600);
        },
        activeManifest.id
      );
      return;
    }

    if (allTourStops.length > 0) {
      const stop = allTourStops[stopIdx];
      if (!stop) {
        setTourActive(false);
        return;
      }
      onFocusRegion(stop.regionId);
      speakText(
        stop.narrationText,
        () => {
          dwellRef.current = window.setTimeout(() => {
            if (stopIdx + 1 < allTourStops.length) {
              setStopIdx((s) => s + 1);
            } else {
              setTourActive(false);
            }
          }, 600);
        },
        `stop-${activeManifest.domain}-${stop.regionId}`
      );
    }
  }, [tourActive, activeManifest?.id, stopIdx, allTourStops.length]);

  const activeTourStop =
    allTourStops.length > 0 ? allTourStops[stopIdx] ?? allTourStops[0] : null;

  const activeStopTags = useMemo(() => {
    if (!activeTourStop || !dataset || isTemporalDataset(dataset)) return [];
    return dataset.records[activeTourStop.regionId]?.tags ?? [];
  }, [activeTourStop, dataset]);

  const activeStopDetails = useMemo(() => {
    if (!activeTourStop || !dataset || isTemporalDataset(dataset)) return [];
    const details = dataset.records[activeTourStop.regionId]?.details as Record<string, unknown> | undefined;
    if (!details) return [];
    return Object.entries(details)
      .filter(([k, v]) => k !== "constituenciesByParty" && k !== "keyNationalConstituenciesByParty" && (typeof v === "string" || typeof v === "number"))
      .slice(0, 3)
      .map(([k, v]) => [k, String(v)] as const);
  }, [activeTourStop, dataset]);

  const activeConstituenciesByParty = useMemo(() => {
    if (!dataset || isTemporalDataset(dataset)) return null;
    if (
      activeManifest?.domain !== "centre-elections" &&
      activeManifest?.domain !== "state-elections"
    ) {
      return null;
    }
    const stopRec = activeTourStop ? dataset.records[activeTourStop.regionId] : undefined;
    const fallbackRec = Object.values(dataset.records)[0];
    const details = (stopRec?.details ?? fallbackRec?.details) as Record<string, unknown> | undefined;
    const raw = (details?.constituenciesByParty ?? details?.keyNationalConstituenciesByParty) as
      | Record<string, unknown>
      | undefined;
    return raw && typeof raw === "object" ? raw : null;
  }, [activeTourStop, activeManifest?.domain, dataset]);

  const activeStopMedia = useMemo(() => {
    if (!activeTourStop || !dataset || isTemporalDataset(dataset)) return null;
    return dataset.records[activeTourStop.regionId]?.media?.[0] ?? null;
  }, [activeTourStop, dataset]);

  const stepTo = (nextIdx: number) => {
    const wasListening = speaking && !tourActive;
    if (!tourActive && speaking) {
      stopSpeech();
    }
    setStopIdx(nextIdx);
    const target = allTourStops[nextIdx];
    if (target) {
      onFocusRegion(target.regionId);
      if (wasListening && activeManifest) {
        speakText(
          target.narrationText,
          undefined,
          `stop-${activeManifest.domain}-${target.regionId}`,
          `state-${activeManifest.domain}-${target.regionId.slice(0, 5)}`
        );
      }
    }
  };

  useEffect(() => {
    const onOtherAudio = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== "story-rail") {
        setTourActive(false);
        stopSpeech();
      }
    };
    window.addEventListener(AUDIO_STOP_EVENT, onOtherAudio);
    return () => window.removeEventListener(AUDIO_STOP_EVENT, onOtherAudio);
  }, []);

  const handleAsideKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (collapsed || allTourStops.length === 0) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepTo((stopIdx + 1) % allTourStops.length);
    } else if (e.key === "ArrowLeft" && stopIdx > 0) {
      e.preventDefault();
      stepTo(stopIdx - 1);
    }
  };

  if (!activeManifest || !domainStory) return null;

  const narrationPayload = chronicle?.narrationText ?? activeTourStop?.narrationText ?? domainStory.thesis;

  const activeAudioKey = chronicle
    ? activeManifest.id
    : activeTourStop
      ? `stop-${activeManifest.domain}-${activeTourStop.regionId}`
      : undefined;

  const handleToggleNarrate = () => {
    if (tourActive || speaking) {
      setTourActive(false);
      stopSpeech();
    } else {
      setCollapsed(false);
      setTourActive(true);
    }
  };

  const handleListenOnce = () => {
    if (speaking) {
      setTourActive(false);
      stopSpeech();
    } else {
      speakText(
        narrationPayload,
        undefined,
        activeAudioKey,
        !chronicle && activeTourStop
          ? `state-${activeManifest.domain}-${activeTourStop.regionId.slice(0, 5)}`
          : undefined
      );
    }
  };

  const handleShareLink = async () => {
    const url = new URL(window.location.href);
    url.pathname = "/explore";
    url.searchParams.set("theme", activeManifest.id);
    url.searchParams.set("story", "1");
    const shareTitle = chronicle ? `${chronicle.year}: ${chronicle.headline}` : activeManifest.name;
    const shareText = chronicle ? chronicle.summary : domainStory.thesis;
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url: url.toString() });
        setShareFeedback("Shared");
      } else {
        await navigator.clipboard.writeText(url.toString());
        setShareFeedback("Link copied");
      }
    } catch {
      setShareFeedback("Copy failed");
    }
    window.setTimeout(() => setShareFeedback(null), 2200);
  };

  const handleExportCard = () => {
    if (!mapCanvas) return;
    const out = document.createElement("canvas");
    out.width = 1200;
    out.height = 630;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    const isLight = document.documentElement.dataset.theme === "light";
    ctx.fillStyle = isLight ? "#EFECE4" : "#12110F";
    ctx.fillRect(0, 0, 1200, 630);

    // Draw live map canvas on right half
    const scale = Math.min(680 / mapCanvas.width, 570 / mapCanvas.height);
    const dw = mapCanvas.width * scale;
    const dh = mapCanvas.height * scale;
    ctx.drawImage(mapCanvas, 500 + (680 - dw) / 2, (630 - dh) / 2, dw, dh);

    // Editorial left panel
    ctx.fillStyle = isLight ? "#FAF8F3" : "#1B1915";
    ctx.fillRect(0, 0, 500, 630);
    ctx.fillStyle = isLight ? "#9E5A14" : "#D99338";
    ctx.font = "700 18px monospace";
    ctx.fillText(
      chronicle ? `POLITIES · ${chronicle.year}` : activeManifest.domain.toUpperCase(),
      40,
      72
    );

    ctx.fillStyle = isLight ? "#1C1915" : "#F3EFE6";
    ctx.font = "700 32px Georgia, serif";
    const headline = chronicle ? chronicle.headline : activeManifest.name;
    const words = headline.split(" ");
    let line = "";
    let y = 125;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 420) {
        ctx.fillText(line, 40, y);
        line = w;
        y += 40;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 40, y);

    ctx.fillStyle = isLight ? "#4A433B" : "#C9C1B2";
    ctx.font = "400 18px system-ui, sans-serif";
    const summary = chronicle ? chronicle.summary : domainStory.thesis;
    const sWords = summary.split(" ");
    line = "";
    y += 52;
    for (const w of sWords) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 420) {
        ctx.fillText(line, 40, y);
        line = w;
        y += 28;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 40, y);

    ctx.fillStyle = "#9C9486";
    ctx.font = "600 15px monospace";
    ctx.fillText(`KSHETRAKA ATLAS · ${BRAND.name}`, 40, 580);

    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `kshetraka-${activeManifest.id}.png`;
    a.click();
    setShareFeedback("Card saved");
    window.setTimeout(() => setShareFeedback(null), 2200);
  };

  if (collapsed) {
    return (
      <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-surface/95 px-3.5 text-xs font-semibold text-primary shadow-md hover:border-[var(--accent-primary)]"
        >
          <span className="font-mono text-accent">
            {chronicle ? chronicle.year : domainStory.calloutStat}
          </span>
          <span>Story &amp; Audio</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Dataset Story and Audio Narration"
      onKeyDown={handleAsideKeyDown}
      className="pointer-events-auto flex min-h-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-surface/95 p-4 shadow-xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
            {chronicle ? `Chronicle · ${chronicle.year}` : `${activeManifest.domain} Story`}
          </span>
          <h2 className="mt-0.5 font-display text-lg font-semibold leading-snug text-primary">
            {chronicle ? chronicle.headline : activeManifest.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Collapse story panel"
          className="min-h-11 min-w-11 rounded-lg px-2 text-xs text-muted hover:bg-subtle hover:text-primary"
        >
          ✕
        </button>
      </div>

      <p className="text-xs leading-relaxed text-secondary">
        {chronicle ? chronicle.summary : domainStory.thesis}
      </p>

      {activeManifest?.domain === "polities" &&
        activeManifest.year !== undefined &&
        activeManifest.year < 1947 && (
          <p className="rounded-lg border border-[var(--border-strong)] bg-elevated px-2.5 py-1.5 text-[11px] leading-snug text-muted">
            <strong className="text-secondary">Archival Reference:</strong> Pre-1947 frontiers (
            {activeManifest.year}) are approximated on modern district polygons; contested claims
            are noted in district Sources.
          </p>
        )}

      {stateScope && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--accent-primary)] bg-subtle px-2.5 py-1.5 text-xs">
          <span className="font-medium text-primary">
            Filtered to: <strong className="text-accent">{stateScope.stateName}</strong>
          </span>
          {onClearStateScope && (
            <button
              type="button"
              onClick={onClearStateScope}
              className="min-h-11 rounded px-2 text-xs font-semibold text-accent hover:bg-surface"
            >
              Show All India ✕
            </button>
          )}
        </div>
      )}

      {chronicle ? (
        <ul className="space-y-1 rounded-xl border border-[var(--border-subtle)] bg-elevated/70 p-2.5 text-xs text-secondary">
          {chronicle.keyChanges.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex items-baseline justify-between rounded-xl border border-[var(--border-subtle)] bg-elevated/70 px-3 py-2">
          <span className="font-mono text-lg font-bold text-accent">{domainStory.calloutStat}</span>
          <span className="text-[11px] text-muted">{domainStory.calloutLabel}</span>
        </div>
      )}

      {(COMPANION_LEDGERS[activeManifest.id] ?? COMPANION_LEDGERS[activeManifest.domain]) && (
        <details className="rounded-xl border border-[var(--border-subtle)] bg-elevated/80 p-3 text-xs">
          <summary className="cursor-pointer font-semibold text-accent">
            {(COMPANION_LEDGERS[activeManifest.id] ?? COMPANION_LEDGERS[activeManifest.domain]).title}
          </summary>
          <ul className="mt-2 space-y-1.5">
            {(COMPANION_LEDGERS[activeManifest.id] ?? COMPANION_LEDGERS[activeManifest.domain]).items.map((item) => (
              <li key={item.name} className="border-t border-[var(--border-subtle)] pt-1.5">
                <p className="font-semibold text-primary">
                  {item.name} <span className="font-mono text-xs text-muted">· {item.scope}</span>
                </p>
                <p className="text-secondary">{item.note}</p>
              </li>
            ))}
          </ul>
        </details>
      )}

      {activeConstituenciesByParty && (
        <section aria-label="Party-Wise Constituencies Won" className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-elevated/80 p-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
            Party-Wise Constituencies Won
          </p>
          <div className="space-y-1.5">
            {Object.entries(activeConstituenciesByParty).map(([party, seats], idx) => {
              const seatList = Array.isArray(seats) ? seats : [String(seats)];
              return (
                <details
                  key={party}
                  open={idx < 2}
                  className="rounded-lg border border-[var(--border-subtle)] bg-surface px-2.5 py-1.5"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-primary">
                    <span className="text-accent">{party}</span>
                    <span className="font-mono text-xs text-muted">{seatList.length} shown</span>
                  </summary>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {seatList.map((s) => (
                      <span
                        key={String(s)}
                        className="rounded bg-elevated px-2 py-0.5 text-xs text-secondary"
                      >
                        {String(s)}
                      </span>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      )}

      {activeTourStop && (
        <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-elevated p-3">
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span className="font-mono uppercase">
              Stop {stopIdx + 1} / {allTourStops.length}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={stopIdx === 0}
                onClick={() => stepTo(Math.max(0, stopIdx - 1))}
                className="min-h-11 rounded px-2.5 text-xs text-secondary hover:bg-subtle disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => stepTo((stopIdx + 1) % allTourStops.length)}
                className="min-h-11 rounded px-2.5 text-xs text-accent hover:bg-subtle"
              >
                Next →
              </button>
            </div>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all duration-300"
              style={{ width: `${((stopIdx + 1) / allTourStops.length) * 100}%` }}
            />
          </div>
          <p className="text-xs font-semibold text-primary">{activeTourStop.title}</p>
          {activeStopMedia && (
            <figure
              key={activeStopMedia.url}
              className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-surface"
            >
              {failedImgUrl === activeStopMedia.url ? (
                <div className="flex h-28 w-full flex-col items-center justify-center gap-1 bg-subtle px-3 text-center text-xs text-muted">
                  <span>Image preview unavailable</span>
                  <span className="max-w-full truncate text-secondary">{activeStopMedia.caption}</span>
                </div>
              ) : (
                <img
                  src={activeStopMedia.url}
                  alt={activeStopMedia.caption}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-28 w-full object-cover"
                  onError={() => setFailedImgUrl(activeStopMedia.url)}
                />
              )}
              <figcaption className="flex items-center justify-between gap-2 px-2 py-1 text-xs text-muted">
                <span className="truncate">{activeStopMedia.caption}</span>
                <a
                  href={activeStopMedia.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 underline hover:text-primary"
                >
                  {activeStopMedia.license.licenseCode}
                </a>
              </figcaption>
            </figure>
          )}
          <p className="text-xs leading-relaxed text-secondary">{activeTourStop.story}</p>
          {activeStopDetails.length > 0 && (
            <dl className="grid grid-cols-1 gap-1 rounded-lg bg-surface/80 p-2 text-[11px]">
              {activeStopDetails.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-2">
                  <dt className="capitalize text-muted">{k}</dt>
                  <dd className="text-right font-medium text-primary">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {activeStopTags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {activeStopTags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleListenOnce}
              className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-surface px-3 text-xs font-semibold text-primary hover:border-[var(--accent-primary)]"
            >
              {speaking && !tourActive ? "❚❚ Pause Card Audio" : "▶ Listen to This Card"}
            </button>
            <button
              type="button"
              onClick={() => onInspectRegion(activeTourStop.regionId)}
              className="min-h-11 px-2 text-xs font-medium text-accent hover:underline"
            >
              Inspect Details →
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2.5">
        <button
          type="button"
          onClick={handleToggleNarrate}
          className={`min-h-11 flex-1 rounded-lg px-3 text-xs font-semibold transition ${
            tourActive
              ? "bg-subtle text-accent ring-1 ring-[var(--accent-primary)]"
              : "bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
          }`}
        >
          {tourActive ? "❚❚ Stop Guided Tour" : "▶ Narrated Tour"}
        </button>

        <button
          type="button"
          onClick={handleListenOnce}
          aria-label={speaking ? "Stop narration" : "Listen to this step"}
          className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs font-medium text-primary hover:bg-subtle"
        >
          {speaking ? "Mute" : "Listen"}
        </button>

        <button
          type="button"
          onClick={() => {
            const next: 1 | 1.25 | 1.5 = speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : 1;
            setSpeed(next);
            if (audioElRef.current) {
              audioElRef.current.playbackRate = next;
            }
          }}
          aria-label={`Playback speed ${speed}x`}
          className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-elevated px-2.5 font-mono text-xs text-secondary hover:bg-subtle"
        >
          {speed}x
        </button>
      </div>

      <div role="status" aria-live="polite" className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>Voice:</span>
        <span className="font-medium text-accent">
          {voiceSource === "browser"
            ? "Browser Voice (Fallback)"
            : voiceSource === "unavailable"
              ? "Audio Unavailable"
              : "Studio Audio (Single Voice)"}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShareLink}
            className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-elevated px-3 text-xs font-medium text-secondary hover:text-primary"
          >
            Share Link
          </button>
          <button
            type="button"
            onClick={handleExportCard}
            className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-elevated px-3 text-xs font-medium text-secondary hover:text-primary"
          >
            Save Card
          </button>
        </div>
        {shareFeedback && (
          <span className="font-mono text-[11px] text-accent">{shareFeedback}</span>
        )}
      </div>
    </aside>
  );
}
