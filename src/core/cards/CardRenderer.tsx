import { useEffect, useState } from "react";
import type {
  CulturalDataset,
  CulturalRegionRecord,
  TemporalDataset,
  TemporalRegionSlice
} from "../../types/plugin";

interface TemporalCardProps {
  dataset: TemporalDataset;
  slices: TemporalRegionSlice[];
}

export function TemporalPolityCard({ dataset, slices }: TemporalCardProps) {
  const sorted = [...slices].sort((a, b) => b.areaShareBps - a.areaShareBps);
  const primary = sorted[0];
  const primaryPolity = dataset.polities[primary.polityId];

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {primaryPolity?.category ?? "Polity"}
          </p>
          <h3 className="text-base font-semibold text-primary">
            {primaryPolity?.name ?? primary.polityId}
          </h3>
        </div>
        <span className="rounded bg-subtle px-2 py-0.5 font-mono text-xs text-secondary">
          {primary.sovereigntyStatus}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-2 text-xs">
        <div>
          <dt className="text-muted">Ruling Entity</dt>
          <dd className="font-medium text-primary">{primary.rulingEntity}</dd>
        </div>
        <div>
          <dt className="text-muted">Snapshot Date</dt>
          <dd className="font-mono text-secondary">{dataset.snapshotDate}</dd>
        </div>
      </dl>

      {primary.transitionNote && (
        <p className="text-xs leading-relaxed text-secondary">{primary.transitionNote}</p>
      )}

      {sorted.length > 1 && (
        <div className="space-y-1.5 pt-1">
          <p className="text-xs font-medium text-muted">Proportional Territorial Split</p>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-subtle">
            {sorted.map((s) => (
              <div
                key={s.polityId}
                style={{ width: `${s.areaShareBps / 100}%` }}
                className="h-full border-r border-canvas last:border-r-0 bg-accent"
                title={`${dataset.polities[s.polityId]?.name ?? s.polityId}: ${(s.areaShareBps / 100).toFixed(1)}%`}
              />
            ))}
          </div>
          <ul className="space-y-1">
            {sorted.map((s) => (
              <li key={s.polityId} className="flex items-center justify-between text-xs text-secondary">
                <span>{dataset.polities[s.polityId]?.name ?? s.polityId}</span>
                <span className="font-mono">{(s.areaShareBps / 100).toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface CulturalCardProps {
  dataset: CulturalDataset;
  record: CulturalRegionRecord;
}

export function CulturalDetailCard({ dataset, record }: CulturalCardProps) {
  const category = dataset.categories[record.primaryCategoryId];
  const heroMedia = record.media?.[0];
  const [failedImgUrl, setFailedImgUrl] = useState<string | null>(null);
  useEffect(() => {
    setFailedImgUrl(null);
  }, [heroMedia?.url]);

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
      {heroMedia && (
        <figure
          key={heroMedia.url}
          className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-surface"
        >
          {failedImgUrl === heroMedia.url ? (
            <div className="flex h-36 w-full flex-col items-center justify-center gap-1 bg-subtle px-3 text-center text-xs text-muted">
              <span>Image preview unavailable</span>
              <span className="max-w-full truncate text-secondary">{heroMedia.caption}</span>
            </div>
          ) : (
            <img
              src={heroMedia.url}
              alt={heroMedia.caption}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-36 w-full object-cover"
              onError={() => setFailedImgUrl(heroMedia.url)}
            />
          )}
          <figcaption className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs text-muted">
            <span className="truncate">{heroMedia.caption}</span>
            <a
              href={heroMedia.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 underline hover:text-primary"
            >
              {heroMedia.license.licenseCode}
            </a>
          </figcaption>
        </figure>
      )}
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-evergreen">
          {category?.label ?? record.primaryCategoryId}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-primary">{record.summary}</p>
      </div>

      {Array.isArray(record.tags) && record.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {record.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-subtle px-2 py-0.5 text-xs text-secondary"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {record.details && Object.keys(record.details).length > 0 && (
        <dl className="grid grid-cols-1 gap-2 border-t border-[var(--border-subtle)] pt-2 text-xs">
          {Object.entries(record.details).map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <dt className="capitalize text-muted">{k.replace(/([A-Z])/g, " $1")}</dt>
              {v && typeof v === "object" && !Array.isArray(v) ? (
                <dd className="mt-1 space-y-1.5">
                  {Object.entries(v as Record<string, unknown>).map(([party, seats]) => {
                    const seatList = Array.isArray(seats) ? seats : [String(seats)];
                    return (
                      <details
                        key={party}
                        className="rounded-md border border-[var(--border-subtle)] bg-surface px-2.5 py-1.5"
                      >
                        <summary className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-accent">
                          <span>{party}</span>
                          <span className="font-mono text-xs text-muted">{seatList.length} constituencies</span>
                        </summary>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {seatList.map((s) => (
                            <span
                              key={String(s)}
                              className="rounded bg-elevated px-1.5 py-0.5 text-xs text-secondary"
                            >
                              {String(s)}
                            </span>
                          ))}
                        </div>
                      </details>
                    );
                  })}
                </dd>
              ) : (
                <dd className="font-medium text-primary">
                  {Array.isArray(v) ? v.join(", ") : String(v)}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
