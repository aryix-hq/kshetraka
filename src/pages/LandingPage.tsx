import { useState } from "react";
import { BRAND } from "../config/brand";
import type { PluginManifest } from "../types/plugin";
import type { ThemeMode } from "../core/palettes";
import type { InfoRoute } from "./InfoPages";

interface LandingPageProps {
  plugins: Array<PluginManifest & { dataUrl: string; recordCount?: number }>;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onExplore: (pluginId?: string, openStory?: boolean) => void;
  onOpenInfo: (route: InfoRoute) => void;
  onOpenQuiz: () => void;
}

const DISCOVERY_CHIPS = [
  { label: "1953 Andhra & Hyderabad", pluginId: "polities-1953" },
  { label: "92 GI-Tagged Products", pluginId: "gi-tags" },
  { label: "45 UNESCO Sites", pluginId: "unesco-heritage" },
  { label: "103 Historic Battles", pluginId: "historic-battles" },
  { label: "Regional Food", pluginId: "food" }
];

const ERA_STOPS = [
  {
    year: "300 CE",
    pluginId: "polities-300",
    svgUrl: "/hero/polities-300.svg",
    label: "Gupta, Vakataka & Kushan frontier"
  },
  {
    year: "1526",
    pluginId: "polities-1526",
    svgUrl: "/hero/polities-1526.svg",
    label: "First Battle of Panipat & early Mughals"
  },
  {
    year: "1947",
    pluginId: "polities-1947",
    svgUrl: "/hero/polities-1947.svg",
    label: "Independence & princely accessions"
  },
  {
    year: "2026",
    pluginId: "polities-2026",
    svgUrl: "/hero/polities-2026.svg",
    label: "28 States (incl. Keralam) & 8 UTs"
  }
];

const LENS_CARDS = [
  {
    badge: "300 CE → 2026",
    title: "History & Polities",
    detail: "Scrub 1,700+ years of empires, pre-1956 Part A/B/C splits, and state reorganisations.",
    pluginId: "polities-2026"
  },
  {
    badge: "LS · VS · RS",
    title: "Elections",
    detail: "True 543 Parliamentary and 32 State Assembly constituency polygons plus Rajya Sabha delegations.",
    pluginId: "centre-elections-2024"
  },
  {
    badge: "Earth Sciences",
    title: "Rivers, Soil & Wildlife",
    detail: "Explore rivers, soils, minerals, monsoon belts, dams, power plants, forests, and fauna.",
    pluginId: "rivers"
  },
  {
    badge: "Census 2011",
    title: "Languages & Scripts",
    detail: "Discover major spoken languages, scripts, and linguistic families across India's districts.",
    pluginId: "languages-2011"
  },
  {
    badge: "Living Culture",
    title: "Culture & GI Traditions",
    detail: "Regional cuisine, art forms, textiles, and 92 IP India GI-tagged products mapped with CC photos.",
    pluginId: "gi-tags"
  },
  {
    badge: "Heritage",
    title: "UNESCO, Temples & Battles",
    detail: "All 45 UNESCO sites, 121 temple & pilgrimage circuit entries, and 103 decisive battles.",
    pluginId: "unesco-heritage"
  }
];

const STORY_MILESTONES = [
  { year: "1947", pluginId: "polities-1947" },
  { year: "1956", pluginId: "polities-1956" },
  { year: "2000", pluginId: "polities-2000" },
  { year: "2014", pluginId: "polities-2014" },
  { year: "2026", pluginId: "polities-2026" }
];

const MCP_SNIPPET = `curl -s -X POST https://www.kshetraka.in/api/mcp \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_era_snapshot","arguments":{"year":2026}}}'`;

export function LandingPage({
  plugins,
  theme,
  onToggleTheme,
  onExplore,
  onOpenInfo,
  onOpenQuiz
}: LandingPageProps) {
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [activeEraId, setActiveEraId] = useState<string>("polities-1947");
  const activeEra = ERA_STOPS.find((e) => e.pluginId === activeEraId) ?? ERA_STOPS[2];

  const handleCopyMcp = async () => {
    try {
      await navigator.clipboard.writeText(MCP_SNIPPET);
      setCopiedMcp(true);
      setTimeout(() => setCopiedMcp(false), 2000);
    } catch {
      setCopiedMcp(false);
    }
  };

  return (
    <div className="h-dvh w-full overflow-y-auto bg-canvas text-primary">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5 md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-xl font-semibold tracking-tight text-primary">
              Kshetraka
            </span>
            <span className="hidden rounded-full border border-[var(--border-subtle)] bg-surface px-2.5 py-0.5 font-mono text-[11px] text-accent sm:inline">
              Open Atlas
            </span>
          </div>

          <nav aria-label="Landing navigation" className="flex items-center gap-1 md:gap-2">
            <button
              type="button"
              onClick={onOpenQuiz}
              className="hidden min-h-11 rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary sm:inline-flex sm:items-center"
            >
              Quiz
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo("sources")}
              className="min-h-11 rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
            >
              Sources
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo("mcp")}
              className="hidden min-h-11 rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary md:inline-flex md:items-center"
            >
              Open API
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo("support")}
              className="min-h-11 rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary"
            >
              Support
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="min-h-11 min-w-11 rounded-lg border border-[var(--border-subtle)] bg-surface px-3 text-xs font-medium text-primary hover:bg-subtle"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 pt-8 pb-16 md:px-6 md:pt-12">
        {/* Split Hero */}
        <section className="grid gap-6 rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 md:grid-cols-12 md:items-center md:p-10">
          <div className="md:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest text-evergreen">
              Open Knowledge Atlas of India
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-primary md:text-4xl">
              Every district, border, and story across India — since 300 CE.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-secondary md:text-base">
              Scrub 1,700 years of empires, elections, rivers, languages, GI crafts, UNESCO sites,
              and battles on one free, open-source map — with citations and an open MCP API.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onExplore()}
                className="min-h-11 rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--text-inverse)] shadow hover:bg-[var(--accent-primary-hover)]"
              >
                Explore the Map →
              </button>
              <button
                type="button"
                onClick={() => onExplore("polities-1947", true)}
                className="min-h-11 rounded-xl border border-[var(--border-strong)] bg-elevated px-5 py-2.5 text-sm font-medium text-accent hover:bg-subtle"
              >
                ▶ Guided Story: India 1947–2026
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">Jump to:</span>
              {DISCOVERY_CHIPS.map((chip) => (
                <button
                  key={chip.pluginId}
                  type="button"
                  onClick={() => onExplore(chip.pluginId)}
                  className="min-h-9 rounded-full border border-[var(--border-subtle)] bg-elevated px-3 text-xs text-secondary hover:border-[var(--accent-primary)] hover:text-primary"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <aside
            aria-label="Quick era preview switcher"
            className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-elevated p-4 md:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                Interactive Era Preview
              </p>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-accent">
                {activeEra.year}
              </span>
            </div>

            <div className="relative aspect-[7/8] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#141210] p-2">
              <img
                src={activeEra.svgUrl}
                alt={`India polities map preview for ${activeEra.year}: ${activeEra.label}`}
                width={709}
                height={812}
                className="h-full w-full object-contain transition-opacity duration-200"
              />
            </div>

            <div
              role="group"
              aria-label="Select preview era"
              className="grid grid-cols-4 gap-1.5"
            >
              {ERA_STOPS.map((era) => {
                const isActive = era.pluginId === activeEra.pluginId;
                return (
                  <button
                    key={era.pluginId}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveEraId(era.pluginId)}
                    className={`min-h-11 rounded-lg border px-1 font-mono text-[11px] font-semibold tabular-nums transition ${
                      isActive
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                        : "border-[var(--border-subtle)] bg-surface text-secondary hover:border-[var(--accent-primary)] hover:text-primary"
                    }`}
                  >
                    {era.year}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-0.5">
              <p className="min-w-0 flex-1 truncate text-xs text-secondary">{activeEra.label}</p>
              <button
                type="button"
                onClick={() => onExplore(activeEra.pluginId)}
                className="min-h-11 shrink-0 rounded-lg border border-[var(--border-strong)] bg-surface px-3 text-xs font-semibold text-accent hover:border-[var(--accent-primary)] hover:bg-subtle"
              >
                Open {activeEra.year} in Map →
              </button>
            </div>
          </aside>
        </section>

        {/* 4-Stat Provenance Strip */}
        <section
          aria-label="Atlas provenance summary"
          className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-surface p-4 md:grid-cols-4 md:gap-4"
        >
          <div>
            <p className="font-mono text-lg font-semibold tabular-nums text-primary">641 Districts</p>
            <p className="text-xs text-muted">Census 2011 · crosswalk JSON</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold tabular-nums text-primary">
              {plugins.length || 89} Datasets
            </p>
            <p className="text-xs text-muted">Verified citations per record</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold tabular-nums text-primary">300 CE → 2026</p>
            <p className="text-xs text-muted">Historical &amp; modern timelines</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold text-primary">CC BY 4.0</p>
            <p className="text-xs text-muted">
              <a
                href="https://github.com/aryix-hq/kshetraka/blob/main/ATTRIBUTION.md"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-primary"
              >
                Attribution
              </a>{" "}
              ·{" "}
              <a
                href="https://github.com/aryix-hq/kshetraka/blob/main/LICENSES.md"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-primary"
              >
                Licenses
              </a>
            </p>
          </div>
        </section>

        {/* Explore by Lens (2x3 Grid) */}
        <section aria-labelledby="lenses-heading" className="space-y-4">
          <h2 id="lenses-heading" className="font-display text-2xl font-semibold text-primary">
            Explore by Lens
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {LENS_CARDS.map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => onExplore(card.pluginId)}
                className="flex min-h-11 flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-surface p-5 text-left transition hover:border-[var(--accent-primary)]"
              >
                <div>
                  <span className="inline-block rounded bg-subtle px-2 py-0.5 font-mono text-[11px] text-accent">
                    {card.badge}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-primary">{card.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-secondary">{card.detail}</p>
                </div>
                <span className="mt-4 text-xs font-medium text-accent">Open layer →</span>
              </button>
            ))}
          </div>
        </section>

        {/* Spotlight Split: Guided Story + Daily Quiz */}
        <section aria-label="Featured story and daily quiz" className="grid gap-4 md:grid-cols-12">
          <article className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 md:col-span-8">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-evergreen">
                Featured Guided Story · Narrated Audio
              </span>
              <h2 className="mt-2 font-display text-2xl font-semibold text-primary">
                India 1947–2026: Formation of Modern States
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-secondary md:text-sm">
                Step through Independence, the 1953 Andhra carving, 1956 States Reorganisation,
                2000 &amp; 2014 statehood waves, and the 2026 Keralam rename.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {STORY_MILESTONES.map((m) => (
                <button
                  key={m.year}
                  type="button"
                  onClick={() => onExplore(m.pluginId, true)}
                  className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-elevated px-3.5 font-mono text-xs font-semibold tabular-nums text-primary hover:border-[var(--accent-primary)] hover:text-accent"
                >
                  {m.year}
                </button>
              ))}
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 md:col-span-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                5 Questions · Zero Login
              </span>
              <h2 className="mt-2 font-display text-xl font-semibold text-primary">Daily Quiz</h2>
              <p className="mt-2 text-xs leading-relaxed text-secondary">
                Test your knowledge across Indian geography, GI tags, heritage sites, rivers, and
                elections. Streaks stay in your browser.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenQuiz}
              className="mt-5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-elevated px-4 text-xs font-semibold text-primary hover:border-[var(--accent-primary)]"
            >
              Start Daily Quiz →
            </button>
          </article>
        </section>

        {/* Atlas Volumes (Dynamic Domain Catalog) */}
        {plugins.length > 0 && (() => {
          const byDomain = new Map<string, typeof plugins>();
          for (const p of plugins) {
            const list = byDomain.get(p.domain) ?? [];
            list.push(p);
            byDomain.set(p.domain, list);
          }
          const volumes = Array.from(byDomain.entries()).map(([domain, list]) => {
            const sorted = [...list].sort((a, b) => (a.year ?? 0) - (b.year ?? 0));
            const rep = sorted[sorted.length - 1];
            const isSeries = sorted.some((x) => x.temporalMode === "time-series") && sorted.length > 1;
            return {
              domain,
              rep,
              count: sorted.length,
              isSeries,
              span: isSeries ? `${sorted[0].year}–${rep.year}` : rep.temporalMode
            };
          });
          return (
            <section aria-labelledby="datasets-heading" className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 id="datasets-heading" className="font-display text-2xl font-semibold text-primary">
                  Atlas Volumes
                </h2>
                <span className="font-mono text-xs text-muted">
                  {plugins.length} layers across {volumes.length} domains
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {volumes.map(({ domain, rep, count, isSeries, span }) => (
                  <article
                    key={domain}
                    className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-surface p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase text-evergreen">
                          {isSeries ? `${span} · ${count} eras` : span}
                        </span>
                        <span className="font-mono text-[11px] text-muted">
                          {rep.licenseMetadata.licenseCode}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-primary">
                        {domain === "polities" ? "Polities & States Timeline" : rep.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-secondary">
                        {domain === "polities"
                          ? "Constitutional and territorial evolution of India from 300 CE to 2026 across chronological snapshots."
                          : rep.description}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onExplore(rep.id)}
                        className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-elevated px-4 text-xs font-medium text-primary hover:border-[var(--accent-primary)]"
                      >
                        Open in Map →
                      </button>
                      <button
                        type="button"
                        onClick={() => onExplore(rep.id, true)}
                        className="min-h-11 rounded-lg px-3 text-xs font-medium text-accent hover:bg-subtle"
                      >
                        ▶ Story Mode
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })()}

        {/* Built for Builders & Researchers (MCP Band) */}
        <section
          aria-labelledby="builders-heading"
          className="rounded-2xl border border-[var(--border-strong)] bg-elevated p-6 md:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-xl">
              <p className="font-mono text-xs uppercase tracking-widest text-accent">
                Open Data &amp; AI Infrastructure
              </p>
              <h2 id="builders-heading" className="mt-2 font-display text-2xl font-semibold text-primary">
                Connect Kshetraka to AI &amp; Notebooks
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-secondary md:text-sm">
                Stateless JSON-RPC 2.0 MCP endpoint at <code className="font-mono">/api/mcp</code>{" "}
                with 5 read-only tools (<code className="font-mono">list_layers</code>,{" "}
                <code className="font-mono">search_india_atlas</code>,{" "}
                <code className="font-mono">get_region_record</code>,{" "}
                <code className="font-mono">get_era_snapshot</code>,{" "}
                <code className="font-mono">rank_districts</code>), provenance envelopes, and zero
                API keys.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenInfo("mcp")}
                className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-surface px-4 text-xs font-semibold text-primary hover:border-[var(--accent-primary)]"
              >
                MCP Guide →
              </button>
              <a
                href="https://github.com/aryix-hq/kshetraka"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
              >
                View on GitHub
              </a>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <pre className="flex-1 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-surface p-3 font-mono text-[11px] text-primary">
              {MCP_SNIPPET}
            </pre>
            <button
              type="button"
              onClick={handleCopyMcp}
              className="min-h-11 shrink-0 rounded-lg border border-[var(--border-strong)] bg-surface px-4 text-xs font-medium text-primary hover:bg-subtle"
            >
              {copiedMcp ? "Copied ✓" : "Copy curl"}
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-surface/60 px-4 py-6 text-xs text-muted">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p>
            Stewarded by{" "}
            <a
              href={BRAND.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-secondary underline hover:text-primary"
            >
              {BRAND.name}
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a href="/notes" className="min-h-11 inline-flex items-center hover:text-primary">
              Study Notes
            </a>
            <button type="button" onClick={() => onOpenInfo("sources")} className="min-h-11 hover:text-primary">
              Sources
            </button>
            <button type="button" onClick={() => onOpenInfo("privacy")} className="min-h-11 hover:text-primary">
              Privacy
            </button>
            <button type="button" onClick={() => onOpenInfo("support")} className="min-h-11 hover:text-primary">
              Support
            </button>
            <button type="button" onClick={() => onOpenInfo("correct-data")} className="min-h-11 hover:text-primary">
              Correct Data
            </button>
            <button
              type="button"
              onClick={() => onExplore()}
              className="min-h-11 font-semibold text-accent hover:underline"
            >
              Explore the Map →
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
