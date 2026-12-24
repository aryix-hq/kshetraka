const loadedDomains = new Map<string, Record<string, string>>();
const pendingFetches = new Map<string, Promise<void>>();

export function preloadDomainAudio(domain?: string | null): void {
  if (!domain || loadedDomains.has(domain) || pendingFetches.has(domain)) return;
  const p = fetch(`/data/audio/${domain}.json`)
    .then(async (res) => {
      if (res.ok) {
        loadedDomains.set(domain, (await res.json()) as Record<string, string>);
      }
    })
    .catch(() => {})
    .finally(() => {
      pendingFetches.delete(domain);
    });
  pendingFetches.set(domain, p);
}

export const AUDIO_STOP_EVENT = "kshetraka:audio-stop";

export function notifyAudioStarted(source: string): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUDIO_STOP_EVENT, { detail: source }));
  }
}

const MEDIA_BASE_URL = (
  (import.meta as { env?: { VITE_MEDIA_BASE_URL?: string } }).env?.VITE_MEDIA_BASE_URL ?? ""
).replace(/\/+$/, "");

function withMediaBase(url: string): string {
  if (!MEDIA_BASE_URL || /^https?:\/\//i.test(url)) return url;
  return `${MEDIA_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

/**
 * Resolves a story/card audio key to its pre-generated Kokoro-82M `.m4a` URL
 * without bundling the full 1,000+ key manifest into the main JS chunk.
 * Uses optional `VITE_MEDIA_BASE_URL` (for R2 migration) with local fallback.
 */
export function resolveAudioUrl(
  audioKey?: string | null,
  fallbackKey?: string | null
): string | undefined {
  for (const map of loadedDomains.values()) {
    if (audioKey && map[audioKey]) return withMediaBase(map[audioKey]);
    if (fallbackKey && map[fallbackKey]) return withMediaBase(map[fallbackKey]);
  }
  if (loadedDomains.size > 0) return undefined;
  const key = audioKey || fallbackKey;
  return key ? withMediaBase(`/audio/stories/${key}.m4a`) : undefined;
}
