# Kshetraka Atlas — Features & Use Cases Catalog

> **Status**: Living Product & Test Traceability Specification (v2.1)  
> **Companion Specs**: [`prd.md`](./prd.md) | [`DATA_SCHEMA.md`](./DATA_SCHEMA.md) | [`ARCHITECTURE.md`](./ARCHITECTURE.md)

---

## 1. Core Feature Matrix

| Feature ID | Feature Name | Phase | Description |
| :--- | :--- | :--- | :--- |
| **`FEAT-001`** | **Interactive Equal-Area Map Shell (Blank Canvas Default)** | Phase 1 | Pre-projected Albers Equal-Area Canvas 2D map of India (`< 1.5 MB` `.topo.json`). Opens on `/` as a **clean blank canvas of India today** (zero preloaded choropleth) with 60 FPS pan/zoom, hover district tooltips, and URL state sync (`?theme=&region=`). |
| **`FEAT-002`** | **Conditional Time-Series Year Switcher** | Phase 1–2A | Optional temporal control (`YearPill` / `TimelineScrubber`) that **only appears when a `time-series` dataset is loaded** (e.g., `polities` or `languages` across years). Hidden on the blank canvas and when `evergreen` layers (e.g., `art-forms`) are active. Historical deep links (`/year/:year`) remain supported. |
| **`FEAT-003`** | **Unified Indexed Search (`Cmd+K`)** | Phase 1 | Instant client-side search reading from a build-time generated `search-index.<hash>.json` (lazy-loaded on focus). Searches across districts, historical aliases, polities, rulers, cultural tags, and years/eras, presenting grouped preview cards and jumping directly to the matching map region/layer/year. |
| **`FEAT-004`** | **Multi-Plugin Inspection Drawer & Source Inspector** | Phase 1 | Responsive slide-over drawer (desktop) / 3-detent bottom sheet (mobile `< 768px`) showing the active card, secondary plugin tabs, Confidence Badge (`High` / `Medium` / `Disputed`), empty-state `"Help Map This District →"` CTA, and clickable `SourceCitation[]` links. |
| **`FEAT-005`** | **Pure-Data Plugin System & Community Intake** | Phase 0–2B | Zero-code `manifest.json` + `data.json` plugins, CSV importer (`import:csv`), GitHub Issue Forms, and automated CI gates (`verify:schema`, `verify:licenses`, `verify:sources`, `verify:geo`, `verify:bundle`). |
| **`FEAT-006`** | **Evergreen & Time-Varying Cultural Layers** | Phase 2A–2B | Pluggable cultural datasets (`art-forms`, `languages`, `food`, `crops`, `landmarks`, and community packs) keyed to the same canonical `regionId` index—each declaring `temporalMode: "evergreen"` or `"time-series"`. |
| **`FEAT-007`** | **Open-License & Attribution Engine** | Phase 0–1 | Enforces `CC0 1.0`, `CC BY 4.0`, and `CC BY-SA 4.0` (blocking `CC BY-NC`), isolates ShareAlike media, and renders live credits in `AttributionBar`. |
| **`FEAT-008`** | **Daily Quiz Engine (`/quiz`)** | Phase 3 | Zero-Worker static daily quiz pool + Cloudflare D1 atomic aggregate stats, `localStorage` streaks (zero-PII), shareable emoji grid, and bi-directional Map ↔ Quiz links. |
| **`FEAT-009`** | **Instagram & YouTube Media Pipeline** | Phase 4 | Deterministic Canvas 2D + HyperFrames/Remotion generator creating silent-first 9:16 Reels/Shorts and carousels with auto-attribution and `?ref=ig` / `?ref=yt` quiz funnels. |
| **`FEAT-010`** | **Infographic Stories, History & Folk Tales** | Phase 2B | Wiki-encyclopedia storytelling per landmark, art form, dish, or polity rendered as scannable infographic blocks (stat pills, visual timeline, and clearly badged Folklore Callout), lazy-loaded on demand. |
| **`FEAT-011`** | **Multilingual Open-Source Audio Narration** | Phase 2B | Lets users listen to any region or story card in **Indian and foreign languages** via an inline Audio Listen Bar—streaming pre-generated open-source TTS (`AI4Bharat IndicTTS`, `Kokoro-82M`, `Piper`) with zero-cost Web Speech API fallback. |
| **`FEAT-012`** | **Public `/sources`, `/privacy`, `/support` & `/correct-data` Portal** | Phase 1 | Dedicated `/sources` bibliography rendered from `src/data/sources.json`, zero-PII `/privacy` notice (DPDP 2023), ARYIX `/support` page (commercial sponsorships), and `/correct-data` guided form generating pre-filled GitHub Issue Forms for data corrections. |
| **`FEAT-013`** | **Kshetraka MCP Server (AI & Developer Data API)** | Phase 3 | Exposes Kshetraka's verified open datasets (`regions`, `polities`, `art-forms`, `stories`, `sources`) via Model Context Protocol (MCP) — both as an open-source `stdio` package and a Cloudflare-hosted remote MCP endpoint so AI agents and apps can query the data. |
| **`FEAT-014`** | **Technical & Agentic SEO (`INV-SEO-01`, `INV-SEO-02`)** | Phase 1–2A | Build-time SSG route shells, `sitemap-index.xml`, `robots.txt`, `/llms.txt`, **Google Search Console** verification, canonical/OpenGraph tags, sequential headings, and Schema.org JSON-LD (`WebApplication`, `Dataset`). |
| **`FEAT-015`** | **Consent-Gated Analytics & CMP (GA4 + Cookiebot)** | Phase 1–2A | Modular provision for **Google Analytics 4** gated by **Cookiebot (Google Consent Mode v2)** using env placeholders (`VITE_GA_MEASUREMENT_ID`, `VITE_COOKIEBOT_CBID`, `VITE_GSC_VERIFICATION`). Defaults `analytics_storage` to `"denied"` until explicit consent. |
| **`FEAT-016`** | **Scoped Cross-Entity Query Search (`<Topic> in <State/Region>`)** | Phase 2C–3 | Client-side deterministic intent parser in `UnifiedSearch` (`Cmd+K`) that decomposes relational queries like `"food in Karnataka"` or `"historic landmarks in Tamil Nadu"` into `(domain, stateCode)`, loads the target layer, zooms `MapCanvas` to the state's bounding box, dims out-of-scope states, and scopes `StoryRail` stops to that state (`?theme=<id>&state=<stateCode>`). |

---

## 2. Detailed Use Cases (`UC-001` – `UC-012`)

### Exploration & Search

- **`UC-001`: Open Blank Canvas of India Today & Load Any Dataset (`/`)**
  - **Actor**: Learner / Explorer
  - **Flow**:
    1. User opens `/` and sees a **clean blank canvas of India as of today** (all district boundaries rendered neutrally, no dataset loaded yet, **no year selector shown**) plus **3–4 dismissible Quick-Start Chips** (`Art Forms`, `Stones & Rocks`, `Historical Polities`, `Surprise Me`). Clicking any district before loading a layer opens a **District Overview + Layer Launcher** in `RegionDrawer`.
    2. User selects a dataset from `LayerSwitcher` or Quick-Start Chips.
    3. Client lazy-fetches that dataset's `data.<hash>.json` and paints `MapCanvas` + `DynamicLegend`.
    4. **Conditional Year UI**: If the loaded dataset is `time-series`, `YearPill` / `TimelineScrubber` appears (switching to an `evergreen` layer hides it without clobbering the drawer); `/year/:year` and `/layer/:slug` deep links load directly.
  - **Expected Outcome**: `< 1.5s` FCP on 4G; clean zero-clutter blank canvas on entry; `/year/:year` deep links still load that year directly.
  - **Test Case**: `TC-001` (Verify `/` loads blank canvas with no year UI, and loading `evergreen` vs `time-series` toggles `YearPill` visibility).

- **`UC-002`: Instant Unified Search from Index (`FEAT-003`)**
  - **Actor**: Learner / Researcher
  - **Precondition**: Build-time `search-index.<hash>.json` exists.
  - **Flow**:
    1. User clicks the search bar or presses `Cmd+K` / `/`.
    2. Client lazy-fetches `search-index.<hash>.json` (cached in memory after first open).
    3. User types a query (e.g., `"Bangalore"`, `"Madras"`, `"Mysore"`, `"Pondicherry"`, `"Biryani"`, or `"1956"`).
    4. Search presents grouped instant results with preview snippets (modern district + state, historical alias match, active polity/summary, year/theme badge).
    5. User clicks a result or presses `Enter`.
  - **Expected Outcome**: `MapCanvas` smoothly pans/zooms to the target `regionId`, switches to the matching year/theme if needed, and opens `RegionDrawer` with the full record.
  - **Test Case**: `TC-002` (Alias resolution `"Bangalore"` → `IN-KA-525`, disambiguation `"Aurangabad"` MH vs BR, keyboard navigation, and map pan/drawer open).

- **`UC-003`: Inspect Multi-Slice Split District or Disputed Region**
  - **Actor**: Historian / Student
  - **Flow**: User selects a district with `slices.length > 1` (e.g., an enclave-containing district) or `sovereigntyStatus === "disputed"`.
  - **Expected Outcome**: `MapCanvas` renders hatched/split paint; `RegionDrawer` displays each polity slice with `areaShareBps` percentage breakdown, Confidence Badge, neutral `transitionNote`, and `SourceCitation[]` links.
  - **Test Case**: `TC-003` (Verify `sum(areaShareBps) === 10000` rendering and Confidence Badge visibility).

- **`UC-004`: Compare Time-Varying Domains Across Years (`FEAT-002`)**
  - **Actor**: Learner
  - **Precondition**: 2+ snapshots exist for a `time-series` domain (e.g., `polities` or `languages` across multiple years).
  - **Flow**: User steps `TimelineScrubber` between years while viewing a `time-series` layer (or switches to an `evergreen` layer like `art-forms` which stays anchored).
  - **Expected Outcome**: `AbortController` cancels stale fetches; adjacent years prefetch; `time-series` fills update in `< 100 ms` to show shifts (e.g., language prevalence change), while `evergreen` layers remain seamlessly accessible.
  - **Test Case**: `TC-004` (Rapid scrubbing race-condition test + evergreen persistence check).

- **`UC-005`: Cross-Plugin Cultural Exploration (`FEAT-006`)**
  - **Actor**: Curious Explorer
  - **Flow**: User selects a district and switches between `LayerSwitcher` layers (`art-forms`, `languages`, `food`, `crops`, `landmarks`) or clicks secondary plugin tabs inside `RegionDrawer`.
  - **Expected Outcome**: Secondary plugin data lazy-loads on tab click without re-fetching base TopoJSON; `AttributionBar` updates live with the active plugin's license.
  - **Test Case**: `TC-005` (Lazy tab fetch + `AttributionBar` license update).

- **`UC-006`: Handle Unmapped District Empty State**
  - **Actor**: Visitor
  - **Flow**: User clicks a district with `null` data in a partial-coverage plugin.
  - **Expected Outcome**: `RegionDrawer` displays modern district/state metadata, `"No record mapped yet"` message, and a **"Help Map This District →"** button linking to a pre-filled GitHub Issue Form.
  - **Test Case**: `TC-006` (Empty-state render + pre-filled Issue URL check).

- **`UC-007`: Share Deep Link to District & Year**
  - **Actor**: Educator / Student
  - **Flow**: User clicks **"Copy Link to This District"** in `RegionDrawer` and opens the URL in a new browser tab.
  - **Expected Outcome**: New tab loads `/year/:year?region=<regionId>` with SSG OpenGraph metadata, auto-pans to the district, and opens `RegionDrawer`.
  - **Test Case**: `TC-007` (Deep-link hydration + SSG meta tag check).

### Contribution & Governance

- **`UC-008`: Non-Developer Historian Submits Data via Issue Form / CSV**
  - **Actor**: Historian / Community Contributor
  - **Flow**: Contributor submits a GitHub Issue Form or converts a spreadsheet via `npm run import:csv` into `manifest.json` + `data.json`.
  - **Expected Outcome**: Generated JSON passes `verify:schema`, `verify:licenses`, and `verify:sources` without writing any TypeScript/React.
  - **Test Case**: `TC-008` (CSV import → Zod validation pass).

- **`UC-009`: Maintainer Plugs In a New Year or Theme Dataset**
  - **Actor**: Maintainer / Developer
  - **Flow**: Contributor runs `npm run new:plugin` to add a new year (e.g., `1700`, `1857`, `1947`, `1956`, etc.) or theme and opens a PR.
  - **Expected Outcome**: CI runs all 5 `verify:*` gates and deploys an isolated Cloudflare Pages preview URL; `src/core/` remains untouched.
  - **Test Case**: `TC-009` (CI gate rejection on `CC BY-NC`, missing `sourceId`, or bad `areaShareBps`).

### Engagement & Distribution

- **`UC-010`: Play Daily Map Quiz & Maintain Streak (`FEAT-008`)**
  - **Actor**: Daily Player
  - **Flow**: User clicks **"Today's Challenge"** pill on `MapCanvas` (or arrives via `?ref=ig`/`?ref=yt`), answers the daily question on `/quiz`, views the explanation + `"Inspect on the Map →"` link, and copies the shareable emoji grid.
  - **Expected Outcome**: Daily question loads from static pool (0 Worker reads); streak persists in `localStorage`; optional anonymous aggregate submits to Cloudflare D1.
  - **Test Case**: `TC-010` (Deterministic date-seed match + `localStorage` streak increment + D1 submit).

- **`UC-011`: Export 9:16 Social Video / Carousel (`FEAT-009`)**
  - **Actor**: Content Creator / Maintainer
  - **Flow**: Maintainer runs `media-pipeline` for a `SocialExportManifest` (e.g., year transition or district spotlight).
  - **Expected Outcome**: Renders deterministic 9:16 MP4/frames with auto-generated captions, scholarly citations, and `CC BY` / `CC BY-SA` attribution.
  - **Test Case**: `TC-011` (Headless render + attribution text presence check).

- **`UC-012`: Mobile Ergonomic Navigation**
  - **Actor**: Mobile Visitor (`< 768px`)
  - **Flow**: User taps a district on mobile.
  - **Expected Outcome**: `RegionDrawer` opens as a 3-detent bottom sheet (`25% / 60% / 90%`), `MapCanvas` auto-pans the district above the sheet, and all controls meet `>= 44×44px` touch targets.
  - **Test Case**: `TC-012` (Mobile viewport `390×844` visual & touch-target check).

- **`UC-013`: Explore Infographic History & Folk Tales (`FEAT-010`)**
  - **Actor**: Curious Explorer / Student
  - **Precondition**: Selected region/item has `storyIds`.
  - **Flow**: User clicks **"Read Story & Infographic"** inside `RegionDrawer`. Client lazy-fetches `stories/<storyId>.<hash>.json` and renders quick-stat pills, a visual chronological timeline, a clearly badged **Folklore / Oral Tradition** callout with `SourceCitation[]`, and a **"Test your knowledge → /quiz"** CTA.
  - **Expected Outcome**: Choropleth map stays `< 100 ms`; documented history and oral folklore remain clearly separated.
  - **Test Case**: `TC-013` (Lazy story fetch + `narrativeKind` badge + timeline rendering).

- **`UC-014`: Listen to Region & Story Information in Multiple Languages (`FEAT-011`)**
  - **Actor**: Commuter / Accessibility User / Multilingual Learner
  - **Flow**: User selects a language in the Audio Listen Bar (e.g., `English`, `हिन्दी`, `தமிழ்`, `ಕನ್ನಡ`, or foreign languages) and taps **"Listen"** (`>= 44×44px`). Player streams pre-generated open-source TTS (`audioUrl` from IndicTTS/Kokoro/Piper) or speaks `narrationScript` via Web Speech API with Play/Pause and `1x / 1.25x / 1.5x` speed controls.
  - **Expected Outcome**: Audio plays cleanly without blocking map/drawer navigation; stops cleanly when drawer closes or switches region.
  - **Test Case**: `TC-014` (Language track switch, audio state toggle, and cleanup on drawer close).

- **`UC-015`: Switch Dark/Light Theme, Reset Map & Keyboard Navigation (`FEAT-001`)**
  - **Actor**: Desktop / Keyboard / Accessibility User
  - **Flow**: User toggles **Archival Obsidian (Dark)** / **Archival Vellum (Light)**, uses Zoom `+/-` or **Reset View** (`44×44px`), or navigates via `Cmd+K`, `Escape`, and arrow keys.
  - **Expected Outcome**: Theme persists in `localStorage` with zero FOUC (`CLS = 0`); Reset View returns to full India Albers framing; keyboard focus rings (`--focus-ring`) remain clearly visible.
  - **Test Case**: `TC-015` (Zero-FOUC theme reload, Reset View bounding box, and keyboard-only drawer/search flow).

- **`UC-016`: Browse `/sources`, `/privacy`, `/support` & Request Data Correction (`/correct-data`) (`FEAT-012`)**
  - **Actor**: Researcher / Sponsor / Contributor
  - **Flow**: User opens `/sources` to inspect Tier 1/Tier 2 citations, `/privacy` for DPDP zero-PII policy, `/support` for ARYIX commercial sponsorship tiers, or `/correct-data` to pick a district, layer, and source citation and generate a pre-filled GitHub Issue Form for a data correction.
  - **Expected Outcome**: All pages render statically with zero PII collected; `/correct-data` produces a structured, valid correction submission without requiring Git/Node knowledge.
  - **Test Case**: `TC-016` (`/sources` table render, `/support` wording check, and `/correct-data` pre-filled URL generation).

- **`UC-017`: Query Kshetraka Data via MCP Server (`FEAT-013`)**
  - **Actor**: AI Agent / External Developer / Researcher
  - **Flow**: External client connects to `@aryix/kshetraka-mcp` (`stdio`) or the Cloudflare-hosted stateless Streamable HTTP `/api/mcp` endpoint (backed by read-only D1 FTS5) and invokes `kshetraka_list_layers`, `kshetraka_search`, `kshetraka_get_region`, `kshetraka_compare_years`, `kshetraka_get_story`, or `kshetraka_list_sources`.
  - **Expected Outcome**: Returns structured JSON with canonical `regionId`, `atlasUrl` map deep-link, `SourceCitation[]`, and `LicenseMetadata` (`CC BY 4.0` attribution preserved).
  - **Test Case**: `TC-017` (MCP tool schema validation + deterministic JSON response with citations).

- **`UC-018`: Search Engine & AI Crawler Indexing (`FEAT-014`)**
  - **Actor**: Search Engine Crawler / AI Agent
  - **Flow**: Crawler fetches `/`, `/year/:year`, `/layer/:slug`, `/region/:regionId`, `/quiz`, `/sources`, `sitemap-index.xml`, `robots.txt`, or `/llms.txt`.
  - **Expected Outcome**: Receives pre-rendered SSG HTML with `google-site-verification` (when configured), unique `<title>`, `<meta name="description">`, `<link rel="canonical">`, OpenGraph tags, sequential `<h1>`–`<h3>` headings, and valid Schema.org JSON-LD (`Dataset` / `WebApplication`).
  - **Test Case**: `TC-021` (SEO linter + JSON-LD AST validation + `sitemap-index.xml` / `/llms.txt` checks).

- **`UC-019`: Consent-Gated GA4 & Cookiebot Banner (`FEAT-015`)**
  - **Actor**: Website Visitor
  - **Flow**: Visitor loads `/` for the first time; Cookiebot banner renders with explicit **Accept** and **Reject** options (`>= 44×44px`). Visitor either rejects or accepts.
  - **Expected Outcome**: Before consent (or on Reject), Consent Mode v2 keeps `analytics_storage: "denied"` and **zero** `_ga` cookies are set; on Accept, GA4 activates cleanly.
  - **Test Case**: `TC-028` (Consent Mode v2 default-denied check + post-accept `_ga` activation + button touch-target check).

- **`UC-020`: Scoped Cross-Entity Search — `<Topic> in <State/Region>` (`FEAT-016`)**
  - **Actor**: Learner / Traveler / Researcher
  - **Flow**:
    1. User opens `UnifiedSearch` (`Cmd+K`) and types a natural relational query such as `"food in Karnataka"` or `"historic landmarks in Tamil Nadu"`.
    2. Client-side query parser resolves the topic/synonym (`food` / `landmarks`) and geographic scope (`Karnataka` → `IN-29` / `Tamil Nadu` → `IN-33`) in `< 5ms` with zero external API calls, lazily fetching the domain search shard if needed.
    3. Search presents a pinned **Scoped Atlas Action Card** (e.g., `"Food in Karnataka — 6 featured districts"`) above individual district matches.
    4. User selects the card; client loads the `food` (or `landmarks`) layer, flies `MapCanvas` to the state's bounding box, dims other states, updates URL to `?theme=food&state=IN-29`, and scopes `StoryRail` to that state's stops.
  - **Expected Outcome**: Instant `< 100ms` transition to a state-focused interactive story & map view; clearing the state scope chip restores pan-India view.
  - **Test Case**: `TC-029` (Parse `"food in Karnataka"` and `"historic landmarks in Tamil Nadu"`, verify state-scoped map bounding box, dimmed out-of-scope states, and filtered `StoryRail` stop count).
