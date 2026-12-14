import audioManifestJson from "../data/audioManifest.json";

const AUDIO_MANIFEST = audioManifestJson as Record<string, string>;

/**
 * Resolves a story/card audio key to its pre-generated Kokoro-82M `.m4a` URL.
 * Serves `/audio/stories/<key>.m4a` directly from static CDN assets so playback
 * works consistently in both local dev/preview and Cloudflare Pages production.
 */
export function resolveAudioUrl(
  audioKey?: string | null,
  fallbackKey?: string | null
): string | undefined {
  return (
    (audioKey ? AUDIO_MANIFEST[audioKey] : undefined) ??
    (fallbackKey ? AUDIO_MANIFEST[fallbackKey] : undefined)
  );
}
