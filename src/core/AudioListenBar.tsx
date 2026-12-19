import { useEffect, useRef, useState } from "react";
import type { AudioTrack } from "../types/plugin";
import { AUDIO_STOP_EVENT, notifyAudioStarted } from "./audioUrl";

interface AudioTrackWithInline extends AudioTrack {
  inlineText?: string;
}

interface AudioListenBarProps {
  defaultLocale: string;
  tracks: AudioTrackWithInline[];
  regionKey: string;
}

export function AudioListenBar({ defaultLocale, tracks, regionKey }: AudioListenBarProps) {
  const [selectedLocale, setSelectedLocale] = useState(
    () => tracks.find((t) => t.locale === defaultLocale)?.locale ?? tracks[0]?.locale ?? ""
  );
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5>(1);
  const [voiceSource, setVoiceSource] = useState<"studio" | "browser" | "unavailable">("studio");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playingRef = useRef(false);

  const activeTrack = tracks.find((t) => t.locale === selectedLocale) ?? tracks[0];

  const stopPlayback = () => {
    const wasPlaying = playingRef.current;
    playingRef.current = false;
    setPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (wasPlaying && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    stopPlayback();
    setStatusMsg(null);
  }, [regionKey, selectedLocale]);

  useEffect(() => {
    const onOtherAudio = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== "listen-bar") {
        stopPlayback();
      }
    };
    window.addEventListener(AUDIO_STOP_EVENT, onOtherAudio);
    return () => {
      window.removeEventListener(AUDIO_STOP_EVENT, onOtherAudio);
      stopPlayback();
    };
  }, []);

  if (!activeTrack) return null;

  const cycleSpeed = () => {
    const next: 1 | 1.25 | 1.5 = speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : 1;
    setSpeed(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const togglePlay = async () => {
    if (playing) {
      stopPlayback();
      return;
    }

    setStatusMsg(null);
    notifyAudioStarted("listen-bar");
    if (activeTrack.audioUrl || activeTrack.fallbackAudioUrl) {
      const src = activeTrack.audioUrl ?? activeTrack.fallbackAudioUrl;
      if (src) {
        const el = audioRef.current ?? new Audio();
        audioRef.current = el;
        el.src = src;
        el.playbackRate = speed;
        el.onended = () => {
          playingRef.current = false;
          setPlaying(false);
        };
        el.onerror = () => {
          playingRef.current = false;
          setPlaying(false);
          if (activeTrack.inlineText && typeof window !== "undefined" && "speechSynthesis" in window) {
            void startSpeechFallback();
          } else {
            setVoiceSource("unavailable");
            setStatusMsg("Audio stream unavailable.");
          }
        };
        try {
          await el.play();
          playingRef.current = true;
          setVoiceSource("studio");
          setPlaying(true);
          return;
        } catch {
          if (activeTrack.inlineText && typeof window !== "undefined" && "speechSynthesis" in window) {
            await startSpeechFallback();
            return;
          }
          setVoiceSource("unavailable");
          setStatusMsg("Playback blocked or unavailable.");
        }
      }
    }

    async function startSpeechFallback() {
      if (!(activeTrack.transcriptUrl || activeTrack.inlineText) || typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceSource("unavailable");
        setStatusMsg("Audio coming soon for this language.");
        return;
      }
      const voices = window.speechSynthesis.getVoices();
      const targetLocale = activeTrack.locale.toLowerCase();
      const baseLang = targetLocale.split("-")[0];
      const matchVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLocale) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(baseLang)) ??
        (baseLang === "en" ? voices.find((v) => v.lang.toLowerCase().startsWith("en-in")) : undefined);

      try {
        let text = activeTrack.inlineText ?? "";
        if (!text && activeTrack.transcriptUrl) {
          const res = await fetch(activeTrack.transcriptUrl);
          if (!res.ok) throw new Error("Transcript unavailable");
          text = (await res.text()).slice(0, 4000);
        }
        if (!text) throw new Error("Empty narration");
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = activeTrack.locale;
        utter.rate = speed;
        if (matchVoice) utter.voice = matchVoice;
        utter.onend = () => {
          playingRef.current = false;
          setPlaying(false);
        };
        utter.onerror = () => {
          playingRef.current = false;
          setPlaying(false);
        };
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
        playingRef.current = true;
        setVoiceSource("browser");
        setStatusMsg("Using browser voice fallback.");
        setPlaying(true);
      } catch {
        setVoiceSource("unavailable");
        setStatusMsg("Narration script unavailable.");
      }
    }

    await startSpeechFallback();
  };

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause narration" : "Listen to narration"}
          className="flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
        >
          <span>{playing ? "❚❚ Pause" : "▶ Listen"}</span>
        </button>

        {tracks.length <= 1 ? (
          <span className="flex min-h-11 flex-1 items-center rounded-lg border border-[var(--border-subtle)] bg-surface px-2.5 text-xs text-secondary">
            {activeTrack.languageLabel} •{" "}
            {voiceSource === "browser"
              ? "Browser Voice"
              : voiceSource === "unavailable"
                ? "Unavailable"
                : "Studio Audio"}
          </span>
        ) : (
          <>
            <label htmlFor="audio-lang-select" className="sr-only">
              Narration language
            </label>
            <select
              id="audio-lang-select"
              value={selectedLocale}
              onChange={(e) => setSelectedLocale(e.target.value)}
              className="min-h-11 flex-1 rounded-lg border border-[var(--border-strong)] bg-surface px-2 text-xs text-primary"
            >
              {tracks.map((t) => (
                <option key={t.locale} value={t.locale}>
                  {t.languageLabel} •{" "}
                  {voiceSource === "browser" ? "Browser Voice" : "Studio Audio"}
                </option>
              ))}
            </select>
          </>
        )}

        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`Playback speed ${speed}x`}
          className="min-h-11 min-w-11 rounded-lg border border-[var(--border-subtle)] bg-surface px-2 font-mono text-xs text-secondary hover:bg-subtle"
        >
          {speed}x
        </button>
      </div>
      {statusMsg && (
        <p role="status" aria-live="polite" className="mt-1.5 text-xs text-muted">
          {statusMsg}
        </p>
      )}
    </div>
  );
}
