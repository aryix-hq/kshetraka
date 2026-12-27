import { useState } from "react";
import { BRAND } from "../config/brand";
import sourcesJson from "../data/sources.json";
import type { SourceWork } from "../types/plugin";

export type InfoRoute = "sources" | "privacy" | "support" | "correct-data" | "mcp";

interface InfoPagesProps {
  route: InfoRoute;
  onClose: () => void;
}

export function InfoPages({ route, onClose }: InfoPagesProps) {
  const works = Object.values(sourcesJson.works as Record<string, SourceWork>);
  const [corrRegion, setCorrRegion] = useState("");
  const [corrLayer, setCorrLayer] = useState("art-forms");
  const [corrValue, setCorrValue] = useState("");
  const [corrSource, setCorrSource] = useState("");
  const [corrConsent, setCorrConsent] = useState(false);
  const [corrError, setCorrError] = useState<string | null>(null);

  const handleCorrectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCorrError(null);
    if (!corrConsent) {
      setCorrError("Please confirm the CC BY 4.0 open-license release.");
      return;
    }
    // DPDP zero-PII scrubber: reject emails or phone numbers
    if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(corrValue) || /\b\d{10}\b/.test(corrValue)) {
      setCorrError("Do not include personal emails or phone numbers in factual corrections.");
      return;
    }
    const issueUrl = new URL("https://github.com/aryix-hq/kshetraka/issues/new");
    issueUrl.searchParams.set("template", "data-correction.yml");
    issueUrl.searchParams.set("title", `[Data]: ${corrRegion} (${corrLayer})`);
    issueUrl.searchParams.set(
      "body",
      `Region: ${corrRegion}\nLayer: ${corrLayer}\nProposed Value: ${corrValue}\nSource: ${corrSource}`
    );
    window.open(issueUrl.toString(), "_blank", "noopener,noreferrer");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Kshetraka Atlas — ${route}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-scrim)] p-4"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 text-primary shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h1 className="font-display text-2xl font-semibold capitalize">
            {route === "sources"
              ? "Authoritative Sources & Bibliography"
              : route === "privacy"
                ? "Privacy, DPDP 2023 & Grievance Redressal"
                : route === "correct-data"
                  ? "Request a Data Correction"
                  : route === "mcp"
                    ? "MCP Server & Usage Guide"
                    : "Commercial Support & Sponsorships"}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close page"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-elevated text-sm hover:bg-subtle"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1 text-sm leading-relaxed text-secondary">
          {route === "sources" && (
            <>
              <p>
                Every historical, cultural, and earth-science record in Kshetraka Atlas cites
                verifiable Tier 1 primary/agency works or Tier 2 open-licensed datasets.
              </p>
              <ul className="space-y-3">
                {works.map((w) => (
                  <li
                    key={w.sourceId}
                    className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-primary">{w.title}</span>
                      <span className="rounded bg-subtle px-2 py-0.5 font-mono text-[11px] text-accent">
                        {w.tier}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {w.author} · {w.publication} {w.year ? `(${w.year})` : ""}
                    </p>
                    {w.url && (
                      <a
                        href={w.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-xs text-accent underline"
                      >
                        {w.url}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}

          {route === "privacy" && (
            <>
              <section className="space-y-2">
                <h2 className="text-base font-semibold text-primary">Zero-PII Architecture (DPDP Act, 2023)</h2>
                <p>
                  Kshetraka Atlas requires no user accounts, sets zero tracking cookies by default,
                  and stores zero raw IP addresses. Theme preferences and quiz streaks live strictly
                  in your browser&apos;s <code className="font-mono text-xs">localStorage</code>.
                </p>
                <p>
                  Google Tag Manager (<code className="font-mono text-xs">GTM-PZWKHGGG</code>) uses{" "}
                  <strong>Google Consent Mode v2</strong> with all advertising and personalization
                  signals denied (<code className="font-mono text-xs">ad_storage</code>,{" "}
                  <code className="font-mono text-xs">ad_user_data</code>, and{" "}
                  <code className="font-mono text-xs">ad_personalization</code> set to{" "}
                  <code className="font-mono text-xs">denied</code> in{" "}
                  <code className="font-mono text-xs">/gtm-init.js</code>) and aggregate{" "}
                  <code className="font-mono text-xs">analytics_storage</code> enabled solely to
                  measure page views and dataset usage. No user accounts or personal profiles are
                  collected.
                </p>
              </section>

              <section className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <h2 className="text-base font-semibold text-primary">
                  Grievance Officer &amp; DMCA Designated Agent
                </h2>
                <p className="text-xs text-secondary">
                  Operating Entity:{" "}
                  <a
                    href={BRAND.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline"
                  >
                    {BRAND.name}
                  </a>
                </p>
                <p className="text-xs text-secondary">
                  For DPDP erasure requests, IT Rules 2021 grievances, or DMCA / attribution
                  notices, contact:{" "}
                  <a href={`mailto:${BRAND.email}`} className="font-mono text-primary underline">
                    {BRAND.email}
                  </a>
                </p>
              </section>
            </>
          )}

          {route === "support" && (
            <>
              <section className="space-y-2">
                <h2 className="text-base font-semibold text-primary">
                  Open-Source Stewardship by{" "}
                  <a
                    href={BRAND.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {BRAND.name}
                  </a>
                </h2>
                <p>
                  Kshetraka Atlas&apos;s core code (<code className="font-mono text-xs">CC0 1.0</code>)
                  and curated datasets (<code className="font-mono text-xs">CC BY 4.0</code>) are
                  permanently free for learners, educators, and researchers.
                </p>
                <p>
                  Organizations and patrons can back ongoing curation, server-free edge tooling,
                  and multilingual open-source TTS generation through{" "}
                  <strong>commercial sponsorships and support tiers</strong> (with sponsor attribution,
                  priority dataset curation, or hosted institutional API access).
                </p>
                <p className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3 text-xs text-muted">
                  <strong>Tax &amp; Legal Notice:</strong>{" "}
                  <a
                    href={BRAND.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-secondary underline hover:text-primary"
                  >
                    {BRAND.name}
                  </a>{" "}
                  offers commercial sponsorships and patron tiers invoiced as business services (not
                  charitable donations and not eligible for Section 80G tax deductions). Inquiries:{" "}
                  <a href={`mailto:${BRAND.email}`} className="font-mono underline">
                    {BRAND.email}
                  </a>
                  .
                </p>
              </section>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="https://rzp.io/rzp/kshetraka"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
                >
                  Support via Razorpay →
                </a>
                <a
                  href="https://github.com/aryix-hq/kshetraka"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-lg border border-[var(--border-subtle)] bg-surface px-4 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
                >
                  Star on GitHub →
                </a>
              </div>
            </>
          )}

          {route === "mcp" && (
            <>
              <section className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                    JSON-RPC 2.0 · MCP 2024-11-05
                  </span>
                  <span className="rounded border border-[var(--border-subtle)] bg-elevated px-2 py-0.5 font-mono text-[11px] text-secondary">
                    Stateless HTTP · CC BY 4.0
                  </span>
                </div>
                <p>
                  Connect AI agents, notebooks, and developer tools directly to Kshetraka
                  Atlas&apos;s open Indian datasets (culture, polities, rivers, elections, and earth
                  sciences) via the Cloudflare remote MCP endpoint.
                </p>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Endpoint URL
                  </p>
                  <code className="mt-1 block break-all font-mono text-xs text-primary">
                    https://www.kshetraka.in/api/mcp
                  </code>
                </div>
                <p className="rounded-lg border border-[var(--border-strong)] bg-elevated p-3 text-xs text-secondary">
                  <strong className="text-primary">Hosting Status:</strong> Routed at{" "}
                  <code className="font-mono">/api/mcp</code> via{" "}
                  <code className="font-mono">functions/worker.ts</code> and{" "}
                  <code className="font-mono">wrangler.toml</code> (
                  <code className="font-mono">run_worker_first = [&quot;/api/*&quot;]</code>), with{" "}
                  <code className="font-mono">functions/api/mcp.ts</code> also compatible with
                  Cloudflare Pages Functions. A standalone{" "}
                  <code className="font-mono">stdio</code> npm package is planned next.
                </p>
              </section>

              <section className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <h2 className="text-base font-semibold text-primary">Available Tools (5)</h2>
                <ul className="space-y-2">
                  <li className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
                    <code className="font-mono text-xs font-semibold text-accent">list_layers</code>
                    <p className="mt-1 text-xs text-secondary">
                      Returns the full <code className="font-mono">plugins-catalog.json</code> with
                      active layer IDs, domains, titles, licenses, and temporal modes. No arguments
                      required.
                    </p>
                  </li>
                  <li className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
                    <code className="font-mono text-xs font-semibold text-accent">
                      search_india_atlas
                    </code>
                    <p className="mt-1 text-xs text-secondary">
                      Searches districts, states, and core layers via{" "}
                      <code className="font-mono">search-core.json</code>. Parameters:{" "}
                      <code className="font-mono">query</code> (string, required),{" "}
                      <code className="font-mono">limit</code> (number, 1–25, default 10).
                    </p>
                  </li>
                  <li className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
                    <code className="font-mono text-xs font-semibold text-accent">
                      get_region_record
                    </code>
                    <p className="mt-1 text-xs text-secondary">
                      Returns a dataset record (or state default) for a canonical region.
                      Parameters: <code className="font-mono">pluginId</code> (e.g.{" "}
                      <code className="font-mono">food</code>,{" "}
                      <code className="font-mono">landmarks</code>),{" "}
                      <code className="font-mono">regionId</code> (regex{" "}
                      <code className="font-mono">IN-XX</code> or{" "}
                      <code className="font-mono">IN-XX-XXX</code>).
                    </p>
                  </li>
                  <li className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
                    <code className="font-mono text-xs font-semibold text-accent">
                      get_era_snapshot
                    </code>
                    <p className="mt-1 text-xs text-secondary">
                      Returns a historical India polity snapshot (<code className="font-mono">snapshotDate</code>,{" "}
                      <code className="font-mono">eraLabel</code>, polities list, and override counts)
                      for a milestone <code className="font-mono">year</code> (e.g.{" "}
                      <code className="font-mono">1947</code>,{" "}
                      <code className="font-mono">1953</code>,{" "}
                      <code className="font-mono">2026</code>).
                    </p>
                  </li>
                  <li className="rounded-lg border border-[var(--border-subtle)] bg-elevated p-3">
                    <code className="font-mono text-xs font-semibold text-accent">
                      rank_districts
                    </code>
                    <p className="mt-1 text-xs text-secondary">
                      Ranks states or categories by mapped district record count in any plugin.
                      Parameters: <code className="font-mono">pluginId</code> (required),{" "}
                      <code className="font-mono">groupBy</code> (<code className="font-mono">&quot;state&quot;</code> |{" "}
                      <code className="font-mono">&quot;category&quot;</code>),{" "}
                      <code className="font-mono">limit</code> (1–36, default 10).
                    </p>
                  </li>
                </ul>
              </section>

              <section className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <h2 className="text-base font-semibold text-primary">Open Data Downloads (CSV &amp; JSON)</h2>
                <p className="text-xs text-secondary">
                  All datasets are CC BY 4.0 and downloadable directly without API keys or rate limits.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "Catalog (CSV)", href: "/data/exports/catalog.csv" },
                    { label: "GI Tags (CSV)", href: "/data/exports/gi-tags.csv" },
                    { label: "UNESCO Sites (CSV)", href: "/data/exports/unesco-heritage.csv" },
                    { label: "Temples (CSV)", href: "/data/exports/temples-and-shrines.csv" },
                    { label: "Battles (CSV)", href: "/data/exports/historic-battles.csv" },
                    { label: "Food (CSV)", href: "/data/exports/food.csv" },
                    { label: "District Crosswalk (JSON)", href: "/data/district-crosswalk.json" },
                    { label: "Media Manifest (JSON)", href: "/data/media-manifest.json" },
                    { label: "Plugins Catalog (JSON)", href: "/data/plugins-catalog.json" }
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      download
                      className="min-h-11 inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-elevated px-3 font-mono text-[11px] font-medium text-accent hover:border-[var(--accent-primary)] hover:bg-subtle"
                    >
                      ↓ {item.label}
                    </a>
                  ))}
                </div>
              </section>

              <section className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <h2 className="text-base font-semibold text-primary">Usage Guide</h2>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-primary">1. Inspect server metadata</p>
                  <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-elevated p-3 font-mono text-[11px] leading-relaxed text-primary">
{`curl -s https://www.kshetraka.in/api/mcp`}
                  </pre>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-primary">
                    2. Search districts &amp; fetch a record
                  </p>
                  <pre className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-elevated p-3 font-mono text-[11px] leading-relaxed text-primary">
{`curl -s -X POST https://www.kshetraka.in/api/mcp \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "get_region_record",
      "arguments": {
        "pluginId": "food",
        "regionId": "IN-29-572"
      }
    }
  }'`}
                  </pre>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-primary">3. Limits &amp; Security</p>
                  <ul className="list-disc space-y-1 pl-5 text-xs text-secondary">
                    <li>Read-only public datasets; zero authentication or user PII required.</li>
                    <li>
                      Max request payload: <code className="font-mono">8 KB</code>. JSON-RPC batch
                      arrays are rejected (<code className="font-mono">400</code>).
                    </li>
                    <li>
                      CORS enabled (<code className="font-mono">Access-Control-Allow-Origin: *</code>
                      ) for browser and notebook clients.
                    </li>
                  </ul>
                </div>
              </section>
            </>
          )}

          {route === "correct-data" && (
            <form onSubmit={handleCorrectSubmit} className="space-y-3">
              <p className="text-xs text-secondary">
                Submit a factual correction or missing district record. Please do not enter personal
                names, emails, or phone numbers.
              </p>
              <div>
                <label htmlFor="corr-region" className="block text-xs font-medium text-primary">
                  District / Region Name or regionId
                </label>
                <input
                  id="corr-region"
                  required
                  value={corrRegion}
                  onChange={(e) => setCorrRegion(e.target.value)}
                  placeholder="e.g. Mysore (IN-29-577)"
                  className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs text-primary"
                />
              </div>
              <div>
                <label htmlFor="corr-layer" className="block text-xs font-medium text-primary">
                  Dataset Layer
                </label>
                <input
                  id="corr-layer"
                  required
                  value={corrLayer}
                  onChange={(e) => setCorrLayer(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs text-primary"
                />
              </div>
              <div>
                <label htmlFor="corr-value" className="block text-xs font-medium text-primary">
                  Proposed Factual Correction (max 500 chars)
                </label>
                <textarea
                  id="corr-value"
                  required
                  maxLength={500}
                  rows={3}
                  value={corrValue}
                  onChange={(e) => setCorrValue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-elevated p-3 text-xs text-primary"
                />
              </div>
              <div>
                <label htmlFor="corr-source" className="block text-xs font-medium text-primary">
                  Authoritative Source URL (https://)
                </label>
                <input
                  id="corr-source"
                  type="url"
                  required
                  value={corrSource}
                  onChange={(e) => setCorrSource(e.target.value)}
                  placeholder="https://gsi.gov.in/..."
                  className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs text-primary"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-secondary">
                <input
                  type="checkbox"
                  checked={corrConsent}
                  onChange={(e) => setCorrConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span>
                  I confirm this submission uses factual/open sources (no personal data) and I
                  release it under CC BY 4.0 to Project Kshetraka Atlas.
                </span>
              </label>
              {corrError && (
                <p role="alert" className="text-xs font-medium text-red-500">
                  {corrError}
                </p>
              )}
              <button
                type="submit"
                className="min-h-11 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
              >
                Open Pre-Filled Correction Issue →
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
