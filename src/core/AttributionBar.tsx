import type { PluginManifest } from "../types/plugin";

interface AttributionBarProps {
  activeManifest: PluginManifest | null;
}

export function AttributionBar({ activeManifest }: AttributionBarProps) {
  const lic = activeManifest?.licenseMetadata;

  return (
    <footer
      aria-label="License and Data Attribution"
      className="pointer-events-auto z-10 flex min-h-8 items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-surface/95 px-3 py-1 text-xs text-muted shadow-sm"
    >
      <span>
        Base Map:{" "}
        <a
          href="https://github.com/datameet/maps"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-primary"
        >
          DataMeet (CC BY 4.0)
        </a>
      </span>
      {lic && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            Layer: <strong className="font-medium text-secondary">{lic.attribution}</strong> (
            <a
              href={lic.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono underline hover:text-primary"
            >
              {lic.licenseCode}
            </a>
            )
          </span>
          {lic.shareAlikeRequired && (
            <span className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-accent">
              ShareAlike
            </span>
          )}
        </>
      )}
    </footer>
  );
}
