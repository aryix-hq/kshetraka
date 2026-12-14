import audioManifestJson from "../data/audioManifest.json";
import mediaLockJson from "../data/media-lock.json";

const AUDIO_MANIFEST = audioManifestJson as Record<string, string>;
const MEDIA_LOCK_AUDIO = (
  mediaLockJson as { audio?: Record<string, { key: string }> }
).audio ?? {};

/**
 * Resolves a story/card audio key to its Kokoro-82M `.m4a` URL.
 * On deployed Cloudflare Pages (`www.kshetraka.in`), serves the content-addressed R2 object
 * via `/api/media/<r2Key>` (`kshetraka` bucket); locally serves `/audio/stories/<key>.m4a`.
 */
export function resolveAudioUrl(
  audioKey?: string | null,
  fallbackKey?: string | null
): string | undefined {
  const localUrl =
    (audioKey ? AUDIO_MANIFEST[audioKey] : undefined) ??
    (fallbackKey ? AUDIO_MANIFEST[fallbackKey] : undefined);
  if (!localUrl) return undefined;

  const isLocalHost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  if (!isLocalHost && import.meta.env.PROD) {
    const fileName = localUrl.split("/").pop();
    const r2Entry = fileName ? MEDIA_LOCK_AUDIO[fileName] : undefined;
    if (r2Entry?.key) {
      return `/api/media/${r2Entry.key}`;
    }
  }

  return localUrl;
}
