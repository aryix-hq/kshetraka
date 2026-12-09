# Kshetraka Atlas v2.1 — Unified Design, Layout, Color & Typography Guide

> **Prepared By**: Systems Architect, Product Manager & Staff UI/UX Architect  
> **Companion Specs**: [`ARCHITECTURE.md`](./ARCHITECTURE.md) | [`DATA_SCHEMA.md`](./DATA_SCHEMA.md) | [`FEATURES_AND_USE_CASES.md`](./FEATURES_AND_USE_CASES.md)  
> **Invariants Enforced**: `4px/8px` spacing grid · `>= 44×44px` touch targets · Self-hosted OFL-1.1 WOFF2 fonts (`INV-LEGAL-01`) · Native `<dialog>` / `popover` / `@container` (`INV-WEB-01`) · Zero purple/indigo AI gradients · WCAG 2.1 AA (`>= 4.5:1` text, `>= 3.0:1` UI/map boundaries) · `CLS = 0`.

---

## 1. Aesthetic Direction: *Archival Cartography × Crisp Edge UI*

- **Visual Thesis**: Mid-century Survey of India plates and historical South Asian atlases translated into a fast, zero-clutter edge interface.
- **Dark-Mode-First (Archival Obsidian)**: Warm charcoal-umber surfaces (`#12110F`–`#2E2A24`) with warm ivory ink (`#F3EFE6`) and burnished brass (`#E09F3E`) / verdigris (`#3FA796`) accents so choropleth colors pop without cold blue-slate glare.
- **Light Mode (Archival Vellum)**: Warm rag-paper surfaces (`#EFECE4`–`#FAF8F3`) with iron-gall ink (`#1C1915`) and deep sienna (`#9E5A14`) / verdigris (`#176B5E`) accents.
- **Zero-FOUC Theme Init**: A tiny inline script (~250 bytes) in `index.html` / SSG shells reads `localStorage.getItem('kshetraka-theme')` (or `prefers-color-scheme`) before first CSS paint.

---

## 2. Color Palette & Token Architecture (`src/styles/tokens.css`)

Implemented with **Tailwind CSS v4** (`@theme inline`) using a 3-tier token contract (zero arbitrary `[#hex]` or `[17px]` classes).

### 2.1 UI Surfaces, Text, Borders & Accents

| Semantic Token | Dark Mode (Default) | Light Mode | Usage & Contrast |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#12110F` | `#EFECE4` | Full-bleed `MapCanvas` ocean/void background |
| `--bg-surface` | `#1B1916` | `#FAF8F3` | `RegionDrawer`, Layer/Legend rail, cards |
| `--bg-elevated` | `#24211D` | `#FFFFFF` | Floating top bar, `TimelineScrubber`, search dialog |
| `--bg-subtle` | `#2E2A24` | `#E6E1D6` | Hover rows, tag chips, skeleton base |
| `--bg-scrim` | `rgba(12, 11, 9, 0.72)` | `rgba(28, 25, 21, 0.48)` | `<dialog>::backdrop` / mobile sheet scrim |
| `--text-primary` | `#F3EFE6` | `#1C1915` | Headings & body (`>= 13.5:1`) |
| `--text-secondary` | `#C4BBAE` | `#4A433B` | Subtitles, card labels (`>= 7.4:1`) |
| `--text-muted` | `#A19788` | `#635B51` | Citations, coords, placeholders (`>= 4.7:1`) |
| `--text-inverse` | `#12110F` | `#FAF8F3` | Text on filled `--accent-primary` CTAs |
| `--border-subtle` | `#332E27` | `#DDD6C8` | Card hairlines & dividers |
| `--border-strong` | `#786E60` | `#7A7064` | Interactive borders (`>= 3.1:1`) |
| `--accent-primary` | `#E09F3E` | `#9E5A14` | Active year/region, primary CTAs (`>= 5.3:1`) |
| `--accent-primary-hover` | `#EAB35C` | `#844A0E` | Hover state (`120ms cubic-bezier(0.16, 1, 0.3, 1)`) |
| `--accent-secondary` | `#3FA796` | `#176B5E` | Evergreen cultural layer active indicator (`>= 5.8:1`) |
| `--focus-ring` | `#F4C16B` | `#9E5A14` | `2px solid` + `2px` offset `:focus-visible` |

### 2.2 Map Boundary, Confidence & Sovereignty Tokens

| Token / Enum | Dark Mode | Light Mode | Purpose |
| :--- | :--- | :--- | :--- |
| `--map-district-stroke` | `#4A4339` | `#8E8577` | `objects.districts` hairlines (`0.75px` screen-invariant) |
| `--map-district-hover` | `#F3EFE6` | `#1C1915` | Hovered / selected district SVG halo (`2px`) |
| `--map-external-boundary` | `#D8D0C0` | `#2E2821` | `objects.externalBoundary` (`1.5px` solid) |
| `--map-control-line` | `#E09F3E` | `#9E5A14` | `objects.controlLines` (dashed `4 4`) |
| `--map-disputed-fill` | `rgba(217, 119, 87, 0.22)` | `rgba(179, 71, 38, 0.16)` | `objects.disputedZones` diagonal hatch overlay |
| `--map-nodata-fill` | `#1F1D19` | `#E2DDD1` | Unmapped districts (`coverageMode: "partial"`) |
| `Confidence: "high"` | `#163329` / `#5CD6A9` | `#E1F3EC` / `#0E5A3E` | Verified primary/academic consensus badge |
| `Confidence: "medium"` | `#362912` / `#F0B44C` | `#FDF1DA` / `#7D4E07` | Partial/interpolated source badge |
| `Confidence: "disputed"` | `#3B1C19` / `#F28474` | `#FBE5E2` / `#9A2B1F` | Contested / conflicting Tier 1 sources badge |

### 2.3 Colorblind-Safe Choropleth Palette (`src/core/palettes.ts`)

12 qualitative tokens calibrated for **Deuteranopia, Protanopia, and Tritanopia** safety (`verify:schema` enforces $\Delta E_{2000} \ge 12$ between adjacent different polities/categories using `neighbors.json`):

| `paletteToken` | Dark Mode Hex | Light Mode Hex | Historical Polity / Cultural Affinity |
| :--- | :--- | :--- | :--- |
| `ochre-saffron` | `#D99338` | `#C77A1C` | Part A States / Indo-Aryan |
| `peacock-teal` | `#2D9C8F` | `#1B7D72` | Part B States / Dravidian |
| `vermilion-terracotta` | `#D46246` | `#B8472D` | Foreign Enclaves (Goa, Pondicherry) / Red Soil |
| `indus-cerulean` | `#4C8CC4` | `#2B6AA3` | Part C States / Himalayan / Riverine |
| `cardamom-sage` | `#6FA864` | `#4C8242` | Forest & Tribal / Kharif |
| `marigold-amber` | `#E6B84C` | `#B88A18` | Princely Mergers / Deccan |
| `sandstone-rose` | `#CC798E` | `#A64D64` | Protectorates (Sikkim) / Art Forms & Textiles |
| `malabar-olive` | `#9CA64E` | `#6E7822` | Spice Coast / Austroasiatic |
| `ganga-cobalt` | `#5E74B8` | `#3A5096` | Gangetic Plains / Direct Admin |
| `coral-rust` | `#C77858` | `#9E5234` | Arid / Thar / Frontier Regions |
| `turmeric-gold` | `#C9A438` | `#947614` | Classical Kingdoms / Temple Heritage |
| `deccan-slate` | `#7E93A6` | `#556B7D` | Part D / Islands / Tibeto-Burman |

- **Pattern Encoding (`RegionPaint.pattern`)**: `"solid"` (single fill), `"split"` (proportional bands by `areaShareBps`), and `"hatched"` (screen-invariant `45°` `8px`-pitch `CanvasPattern` for `disputed` / `protectorate` status).

---

## 3. Typography & Self-Hosted Font Guidelines (`INV-LEGAL-01`)

- **Zero External CDNs**: Zero requests to `fonts.googleapis.com`, `fonts.gstatic.com`, or `use.typekit.net`.
- **Self-Hosted Subsetted WOFF2 (`src/assets/fonts/`)**:
  1. **Display / Headings**: `Source Serif 4` (OFL-1.1, Latin subsetted variable WOFF2 `400..700`).
  2. **UI & Body**: `IBM Plex Sans` (OFL-1.1, Latin subsetted WOFF2 `400, 500, 600`).
  3. **Monospace Data**: `IBM Plex Mono` (OFL-1.1, ASCII + `°` + `₹` + `–` + arrows, `400, 500`) with `font-variant-numeric: tabular-nums` for `year`, `regionId`, `areaSqKm`, and `areaShareBps`.
- **Zero-CLS Loading**: Preload critical WOFF2s in `index.html` / SSG shells (`<link rel="preload" as="font" type="font/woff2" crossorigin>`), use `font-display: swap` with metric-adjusted local fallback `@font-face` (`size-adjust`, `ascent-override`, `descent-override`), and rely on OS native Indic fonts for non-Latin scripts in `languages` cards.

| Role | Font | Size / Line-Height | Weight | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display** | `Source Serif 4` | `28px / 36px` (Mobile `24px / 32px`) | `600` | Era titles, Quiz headers |
| **H1** | `Source Serif 4` | `22px / 28px` | `600` | District / Polity title in `RegionDrawer` |
| **H2** | `IBM Plex Sans` | `16px / 24px` | `600` | Card section headings |
| **Body** | `IBM Plex Sans` | `14px / 20px` | `400` | Summaries, notes |
| **Label** | `IBM Plex Sans` | `13px / 20px` | `500` | Controls, legend items, tabs |
| **Caption** | `IBM Plex Sans` | `12px / 16px` | `400` | Citations, attribution bar |
| **Mono** | `IBM Plex Mono` | `12px / 16px` | `500` | `regionId`, `areaSqKm`, `areaShareBps`, `year` |

---

## 4. Layout Blueprints & Rendering Architecture

### 4.1 Compositing & Z-Index Stack
- **`z-0` (`MapCanvas`)**: Full-bleed `100vw × 100dvh` (`contain: layout style size`). Renders pre-projected Albers Equal-Area `Path2D`s on HiDPI Canvas 2D (`dpr <= 2.5`) with planar spatial-index hit-testing (`< 0.2ms`, `22px` touch tolerance for micro-enclaves) + synchronized `pointer-events: none` SVG overlay for hovered/selected double-halo highlights (zero Canvas redraw on hover).
- **`z-10` (`HUD & AttributionBar`)**: Map zoom/reset (`44×44px`), `32px` bottom-right `AttributionBar` (live license + ShareAlike badge).
- **`z-20` (`Layer & Legend Rail`)**: Left rail (`280px`, collapsible to `48px`) on desktop; collapsed `44px` `"Legend"` popover pill (`popover="auto"`) on mobile.
- **`z-30` (`Top Bar & Conditional Year Dock`)**:
  - Top bar (`56px` desktop / `48px` mobile): Brand badge, `UnifiedSearch` (`Cmd+K`, native `<dialog>.showModal()`), `LayerSwitcher` (grouped into **Evergreen** vs **Time-Series**, with `"Select a dataset"` prompt on the blank `/` canvas), Theme toggle, and **`"Today's Challenge"`** Quiz pill.
  - Bottom-center (`YearPill` / `TimelineScrubber`): **Hidden by default** on the `/` blank canvas and whenever an `evergreen` layer (e.g., `art-forms`) is active. **Rendered only** when a `time-series` dataset is loaded.
- **`z-40` (`RegionDrawer`)**:
- **Desktop (`>= 1024px`)**: `400px` right slide-over (`@container drawer` internals, `240ms` slide); Left Layer/Legend rail (`280px`, collapsible to `48px`).
- **Tablet (`768px–1023px`)**: `340px` right slide-over; Left Layer/Legend rail **auto-collapses to a `48px` icon/popover strip** whenever `RegionDrawer` is open so at least `~380px+` (`>= 50%`) of `MapCanvas` remains unobstructed in iPad portrait (`768×1024`), with `>= 44×44px` touch targets and pointer/hover support.
- **Mobile (`< 768px`)**: **3-Detent Bottom Sheet** (`25%` peek / `60%` detail / `90%` full sources) driven by `PointerEvents` + `translate3d` in `rAF`, `48px` compact top bar, and collapsed `44px` Legend popover pill (`popover="auto"`).
- **Auto-Pan Safe Zone**: Selecting a district pans `MapCanvas` so the district is never hidden behind the drawer/sheet across all 3 breakpoints (`390×844`, `768×1024`, `1440×900`).

### 4.2 `RegionDrawer` Content Order & Floor States
1. **Header**: Modern `name`, `stateName`, mono `regionId` + `areaSqKm`, historical `alias` chip.
2. **Confidence Badge**: Immediately visible (`High`, `Medium`, or `Disputed`).
3. **Active Layer Card**: Rendered by `src/core/cards/` from `manifest.cardLayout`.
4. **Audio Listen Bar (`FEAT-011`)**: Compact `44px`-tall inline player (`Play/Pause`, `1x / 1.25x / 1.5x` speed, progress bar) streaming `audioUrl` or falling back to Web Speech API (`narrationScript`).
5. **Infographic Story Block (`FEAT-010`)** *(lazy-loaded when `storyIds` present)*: 3–4 quick-stat pills (`keyFacts`), vertical mini-timeline (`timelineSteps`), and a clearly badged **Oral Tradition / Folk Tale** callout (`folkloreCallout`).
6. **Multi-Slice `areaShareBps` Bar** *(if `slices.length > 1`)*: Proportional stacked bar + per-polity breakdown.
7. **Secondary Layer Tabs**: Lazy-loads clicked plugin `data.<hash>.json` on demand.
8. **Source Inspector**: Native `<details>`/`<summary>` (expanded by default when `confidence === "disputed"`).
9. **Sticky Footer (`>= 44×44px`)**: **`"Copy Link"`** + **`"Help Map This District →"`**.
10. **Empty / Error States**: Unmapped districts show modern metadata + `"Help Map This District →"` + chips for available layers; network errors show inline `"Retry"` without infinite spinners.
