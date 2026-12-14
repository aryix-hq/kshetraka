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

/**
 * Resolves a story/card audio key to its pre-generated Kokoro-82M `.m4a` URL
 * without bundling the full 1,000+ key manifest into the main JS chunk.
 */
export function resolveAudioUrl(
  audioKey?: string | null,
  fallbackKey?: string | null
): string | undefined {
  for (const map of loadedDomains.values()) {
    if (audioKey && map[audioKey]) return map[audioKey];
    if (fallbackKey && map[fallbackKey]) return map[fallbackKey];
  }
  const key = audioKey || fallbackKey;
  return key ? `/audio/stories/${key}.m4a` : undefined;
}
