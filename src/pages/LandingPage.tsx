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

const WHATS_NEW = [
  {
    badge: "Atlas",
    title: "641 Districts Across India",
    detail: "Explore every district's borders, rivers, soil, wildlife, and local traditions on one interactive map."
  },
  {
    badge: "Timelines",
    title: "300 CE → 2026 Borders & Elections",
    detail: "Scrub through historical polities, state reorganisations, Lok Sabha mandates, and Vidhan Sabha histories with narrated stories."
  },
  {
    badge: "Open API",
    title: "Search (⌘K) & Remote MCP (/mcp)",
    detail: "Query \"food in Karnataka\" in the atlas or connect AI tools and research notebooks via our stateless CC BY 4.0 MCP endpoint."
  }
];

export function LandingPage({
  plugins,
  theme,
  onToggleTheme,
  onExplore,
  onOpenInfo,
  onOpenQuiz
}: LandingPageProps) {
  return (
    <div className="h-dvh w-full overflow-y-auto bg-canvas text-primary">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 md:px-6">
        <div className="flex items-center gap-3">
          <span className="font-display text-xl font-semibold tracking-tight text-primary">
            Kshetraka Atlas
          </span>
          <span className="hidden rounded-full border border-[var(--border-subtle)] bg-surface px-2.5 py-0.5 font-mono text-[11px] text-accent sm:inline">
            v1.0 · Open Source
          </span>
        </div>

        <nav aria-label="Landing navigation" className="flex items-center gap-2">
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
            className="hidden min-h-11 rounded-lg px-3 text-xs font-medium text-secondary hover:bg-subtle hover:text-primary sm:inline-flex sm:items-center"
          >
            MCP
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
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 pt-8 pb-16 md:px-6 md:pt-14">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 md:p-10">
          <p className="font-mono text-xs uppercase tracking-widest text-evergreen">
            Open Knowledge Atlas of India
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-primary md:text-4xl">
            Time-Aware, Open-Data Geography Across 641 Districts of India
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary md:text-base">
            Built for students, educators, researchers, and developers — Kshetraka Atlas connects
            history (300 CE → 2026), culture, languages, elections, and earth sciences on one open
            map with verifiable citations, Creative Commons licensing, and a live MCP API.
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
              className="min-h-11 rounded-xl border border-[var(--accent-primary)] bg-elevated px-5 py-2.5 text-sm font-semibold text-accent hover:bg-subtle"
            >
              ▶ Guided Story: India 1947–2026
            </button>
            <button
              type="button"
              onClick={onOpenQuiz}
              className="min-h-11 rounded-xl border border-[var(--border-strong)] bg-elevated px-5 py-2.5 text-sm font-semibold text-primary hover:bg-subtle"
            >
              Daily Quiz
            </button>
            <a
              href="https://github.com/aryix-hq/kshetraka"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-elevated px-5 py-2.5 text-sm font-medium text-primary hover:bg-subtle"
            >
              View on GitHub
            </a>
          </div>
        </section>

        <section aria-labelledby="whats-new-heading" className="space-y-4">
          <h2 id="whats-new-heading" className="font-display text-2xl font-semibold text-primary">
            What&apos;s New
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {WHATS_NEW.map((item) => (
              <article
                key={item.title}
                className="rounded-xl border border-[var(--border-subtle)] bg-surface p-5"
              >
                <span className="inline-block rounded bg-subtle px-2 py-0.5 font-mono text-[11px] text-accent">
                  {item.badge}
                </span>
                <h3 className="mt-3 text-base font-semibold text-primary">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-secondary">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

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
                <span className="font-mono text-xs text-muted">{plugins.length} layers across {volumes.length} domains</span>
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
                          ? "Constitutional and territorial evolution of India from 1947 to 2026 across 17 chronological snapshots."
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
                        onClick={() => onExplore(isSeries ? rep.id : rep.id, true)}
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
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onOpenInfo("sources")} className="min-h-11 hover:text-primary">
              Sources
            </button>
            <button type="button" onClick={() => onOpenInfo("privacy")} className="min-h-11 hover:text-primary">
              Privacy
            </button>
            <button type="button" onClick={() => onOpenInfo("support")} className="min-h-11 hover:text-primary">
              Support
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
