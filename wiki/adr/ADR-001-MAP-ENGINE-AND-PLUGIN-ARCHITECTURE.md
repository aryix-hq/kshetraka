# ADR-001: Map Rendering Engine, Pure-Data Plugins & Cloudflare Edge Boundaries

- **Status**: Accepted
- **Date**: 2026-12-09
- **Deciders**: Principal Systems Architect, Product Manager

---

## 1. Context
Kshetraka Atlas v2.0 requires:
1. `< 350 KB` compressed initial JS bundle and `< 1.5s` 4G First Contentful Paint.
2. Accurate equal-area representation of India's districts (`areaSqKm` / `areaShareBps`) and support for 750+ polygons at 60 FPS on mobile.
3. Extensibility for non-developer historians and community contributors without bundle bloat or CI execution risks.
4. Zero-cost hosting on Cloudflare Pages + Workers Free Tier (100k req/day, 10 ms CPU/request).

---

## 2. Decisions

### Decision A: Map Engine — Pre-Projected `d3-geo` + `topojson-client` Canvas 2D (vs. MapLibre GL JS)
- **Chosen**: Pre-project district TopoJSON at build time using **Albers Equal-Area Conic** (`parallels [12, 32]`, `center [79, 22]`) and render via **`d3-geo` + `topojson-client` on HiDPI HTML5 `<canvas>`** with an offscreen hit-buffer/spatial index and lightweight SVG highlight overlay.
- **Rejected**: MapLibre GL JS (~220–270 KB gzipped alone, forces Web Mercator `EPSG:3857` area distortion, WebGL flakiness in headless Phase 4 video rendering).
- **Consequences**: ~20 KB gzipped map footprint, zero runtime trig projection overhead on pan/zoom, and 100% deterministic frame rendering in Phase 4 HyperFrames/Remotion pipelines.

### Decision B: Plugin Architecture — Pure Declarative JSON + Lazy Catalog Loading
- **Chosen**: Plugins consist strictly of `manifest.json` + `data.json` (zero `.ts`/`.tsx`). All card UI templates live in `src/core/cards/` selected via `cardLayout`. Vite emits a ~10 KB `plugins-catalog.<hash>.json` and lazy-loaded per-plugin JSONs (`dist/data/plugins/<id>.<hash>.json`), with `AbortController` cancellation and adjacent-year prefetching.
- **Rejected**: Static `src/plugins/registry.ts` imports + contributor-authored TSX `renderDrawerCard()`.
- **Consequences**: Initial JS stays `< 350 KB` regardless of how many years/themes are added; historians can contribute via JSON, CSV, or GitHub Issue Forms; zero merge conflicts in `registry.ts`.

### Decision C: Daily Quiz Delivery — Static Build-Time Pool + Cloudflare D1 Atomic Stats
- **Chosen**: Daily quiz questions are served from static pre-built assets (`public/data/quiz/` or deterministic date-seeded pool on Cloudflare Pages CDN = **0 Worker invocations**). Optional anonymous aggregate stats (`POST /api/quiz/submit`) use **Cloudflare D1** atomic `ON CONFLICT DO UPDATE` SQL protected by Turnstile/WAF rate limits.
- **Rejected**: Workers KV for counters (no atomic increment, lost updates under concurrency) or per-request Worker quiz generation (burns 100k/day quota and risks 10 ms CPU limits).

### Decision D: SEO & Social Previews — Build-Time SSG Route Shells
- **Chosen**: Post-build script emits static HTML shells (`dist/year/:year.html`, `dist/layer/:slug.html`, `dist/quiz.html`) with pre-populated OpenGraph/canonical/JSON-LD tags, plus `public/_headers` and `public/_routes.json`.
- **Rejected**: Runtime Worker SSR.

## Consequences & Trade-offs
- **Benefits**: Zero-runtime-DB static hosting on Cloudflare Pages, deterministic Canvas2D rendering across 641+ districts and custom PC/AC/polity topologies, and strict Zod/license validation at build time.
- **Trade-offs**: Updating datasets or adding new themes requires rebuilding `public/data/` catalogs and SSG HTML shells, and client-side search/history rely on sharded JSON + `localStorage`.
