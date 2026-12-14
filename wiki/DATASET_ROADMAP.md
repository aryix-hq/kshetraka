# Kshetraka Atlas — Phased Dataset Ingestion Roadmap

> **Purpose**: Turn Kshetraka Atlas into an interactive visual wiki and encyclopedia of India by onboarding datasets in controlled waves—preventing Phase 1 data-entry bottlenecks while keeping `src/core/` untouched.  
> **Companion Specs**: [`DATA_SCHEMA.md`](./DATA_SCHEMA.md) | [`CONTRIBUTION_GUIDE.md`](./CONTRIBUTION_GUIDE.md)

---

## Authoritative Source Tiers

Every dataset added to `src/plugins/` must register its references in `src/data/sources.json` and pass `npm run verify:licenses` and `npm run verify:sources`:

1. **Official Geospatial & Earth-Science Agencies**:
   - **[Geological Survey of India (GSI)](https://gsi.gov.in/home/)** — Lithology, rock types, mineral belts, mines, and geological formations.
   - **Survey of India** — Official national boundary references and cartographic standards.
   - **ISRO National Remote Sensing Centre (NRSC / Bhuvan)** — Land use, river basins, physiography, and remote sensing datasets.
   - **Ministry of Earth Sciences (MoES)** — Climate zones, monsoon, coastal, and earth-system datasets.
   - **State & UT GIS Portals (All Regions)** (e.g., Karnataka K-GIS, Tamil Nadu TNGIS, Telangana T-GIS, Maharashtra MRSAC, Kerala KSDI, Rajasthan Rajdharaa, and NIC BharatMaps) — High-granularity regional/state-level layers across all Indian states and Union Territories.
2. **Historical & Cultural Sources**:
   - Constitutional Schedules, Historical Reorganization Acts, Schwartzberg (*Historical Atlas of South Asia*), R.C. Majumdar, Imperial/District Gazetteers, GI Registry, Census of India, and DataMeet Community Maps (`CC BY 4.0`).

> [!IMPORTANT]
> **License Check Before Ingestion**: Government portals (GSI, NRSC, MoES, K-GIS) vary between **Government Open Data License (GODL-India)**, `CC BY 4.0`, and restricted terms. Each dataset PR must record the exact open license in `manifest.json` (`verify:licenses` blocks non-open or `NC` terms).

---

## 5-Wave Dataset Rollout

| Wave | Target Phase | Datasets Added | `temporalMode` | Primary Sources |
| :--- | :--- | :--- | :--- | :--- |
| **Wave 1** | **Phase 1 (MVP)** | `art-forms` (`evergreen`) + baseline `polities-<year>` (100% coverage via `stateDefaults` + 30–50 Spotlight Districts) | `evergreen` + `time-series` | Ministry of Culture, Schwartzberg, Gazetteers |
| **Wave 2** | **Phase 2A** | Second `polities` year snapshot + multi-year `languages` shifts | `time-series` | Census of India, Linguistic Survey, Reorganisation Acts |
| **Wave 3** | **Phase 2B** | `art-forms`, `landmarks`, `rivers` + **`StoryRail` / `StoryInfographic`** + Browser Web Speech fallback | `evergreen` (or `time-series` where applicable) | Ministry of Culture, Survey of India, Wikimedia Commons (`CC0`/`CC BY`/`CC BY-SA`), District Gazetteers |
| **Wave 3B (Bridge)** | **Phase 2C (Current)** | **1. Local Open-Source TTS Pipeline (`Kokoro-82M` + `AI4Bharat IndicTTS` + `Ollama`)**: Offline narration script generation & `.opus`/`.m4a` synthesis to Cloudflare R2 / `/audio/` for `StoryRail` & `AudioListenBar` (Web Speech as fallback).<br>**2. Dataset & Storyline Completion**: Fill incomplete `records`, `stories`, `tourStops`, and `keywords` across `art-forms`, `landmarks`, `languages`, `rivers`, and `polities`, plus add `food` & `crops` + completeness gate (`verify:completeness`). | `evergreen` + `time-series` | Ministry of Culture, GI Registry, Census of India, Survey of India, District Gazetteers |
| **Wave 4** | **Phase 3 (Earth Sciences & Platform)** | `stones-and-rocks`, `mines-and-minerals`, `physiography-and-soils`, `state-gis-spotlights` + **Daily Quiz (`/quiz`)** + **Kshetraka MCP Server** + **Wave 2/3 Enrichment** (expand `art-forms`, `crops`, `rivers`, `languages` via `n8n` + `fetch-media.mjs`, upgrade to `Kokoro-82M` + `AI4Bharat IndicTTS` multilingual neural voices, generalize `qa-food-story.ts` across all themes, and remove legacy `LayerSwitcher.tsx`) | `evergreen` | **GSI** (`gsi.gov.in`), **Survey of India**, **ISRO NRSC**, **MoES**, **State/UT GIS Portals (All Regions)** |
| **Wave 5** | **Phase 4+ (Community)** | Additional historical eras (`1947`, `1857`, `1700`, `300 CE`, etc.), `textiles`, `biodiversity`, state GIS portals, and expanded foreign-language TTS tracks | Both | Community PRs, CSV imports, GitHub Issue Forms |

---

## Phase 3 Execution Breakdown (Current Milestone)

1. **Phase 3A — Automated Quality & R2 Media Foundation**:
   - Playwright E2E suite (`tests/e2e/atlas.spec.ts`) covering `TC-001`, `TC-002`, `TC-012`, `TC-015`, `TC-016`, `TC-029`.
   - Cloudflare R2 media mirroring script (`scripts/mirror-media-r2.mjs`) with `media-lock.json` provenance + `Content-Type` / `nosniff` verification.
2. **Phase 3B — Earth Sciences (Wave 4)**:
   - `stones-and-rocks` (GSI geological provinces: Deccan Traps, Dharwar Craton, Vindhyan Supergroup, Gondwana, Himalayan Metamorphics).
   - `mines-and-minerals` (GSI / IBM mineral belts: Coal, Iron Ore, Bauxite, Gold, Diamond, Mica, Copper, Limestone).
   - `physiography-and-soils` (NRSC / MoES physiographic divisions & soil orders).
3. **Phase 3C — Wave 2/3 Parity & Neural Multilingual TTS**:
   - Expand `art-forms`, `crops`, `rivers`, and `languages-2011` via `n8n` + `fetch-media.mjs`; upgrade `generate-tts.py` to `Kokoro-82M` + `AI4Bharat IndicTTS`; generalize `qa-themes.ts`; remove legacy `LayerSwitcher.tsx`.
4. **Phase 3D — Daily Quiz (`/quiz` + D1) & Kshetraka MCP Server (`/api/mcp`)**.

---

## Plugin Ideas & Backlog Catalog (Expandable Over Time)

### 1. Culture, Performing Arts & Craft (`evergreen`)
- **`dances-and-performing-arts`**: Classical dances (Bharatanatyam, Kathak, Kathakali, Kuchipudi, Odissi, Manipuri, Mohiniyattam, Sattriya) + regional folk dances (Yakshagana, Chhau, Bihu, Garba, Lavani, Ghoomar, Dollu Kunitha).
- **`art-forms-and-painting`**: Madhubani, Warli, Pattachitra, Tanjore, Mysore, Kalamkari, Gond, Miniature traditions.
- **`textiles-and-handlooms`**: Banarasi, Kanchipuram, Chanderi, Patola, Pochampally Ikat, Muga Silk, Pashmina, Khadi belts (GI Registry + Ministry of Textiles).
- **`music-and-instruments`**: Hindustani & Carnatic gharanas, folk instruments (Santoor, Veena, Shenai, Dhol, Sarangi, Mridangam).
- **`festivals-and-fairs`**: Regional harvest & cultural festivals (Pongal, Onam, Bihu, Hornbill, Pushkar, Kumbh, Thrissur Pooram).

### 2. Culinary & Agriculture (`evergreen` / `time-series`)
- **`food-and-culinary`**: Staple grains, iconic regional dishes, street food trails, sweet traditions, and GI-tagged foods.
- **`crops-and-agro-zones`**: Kharif/Rabi/Zaid crop belts, spice corridors (cardamom, pepper, saffron, turmeric), tea/coffee regions, and soil profiles.

### 3. Heritage, Architecture & Landmarks (`evergreen`)
- **`landmarks-and-heritage`**: UNESCO World Heritage Sites, stepwells (baoris), rock-cut caves, forts, palaces, and ancient universities (ASI + Wikimedia CC).
- **`sacred-and-pilgrimage-circuits`**: Temple architectures (Nagara, Dravida, Vesara), Jyotirlingas, Shakti Peethas, Buddhist circuits, Sufi shrines, and historic mosques/churches/gurudwaras.
- **`museums-and-archives`**: National/state museums, archaeological sites (Indus Valley, Megalithic, Sangam sites).

### 4. Earth Sciences, Mines & Geography (`evergreen`)
- **`stones-and-rocks`** *(GSI)*: Deccan Traps (Basalt), Chota Nagpur Granite-Gneiss, Vindhyan Sandstone, Makrana Marble, Dharwar Schists.
- **`mines-and-minerals`** *(GSI / IBM)*: Coal (Jharia, Raniganj), Iron Ore (Bailadila, Singhbhum, Bellary), Gold (Kolar, Hutti), Diamond (Panna), Bauxite, Mica, Copper.
- **`rivers-and-watersheds`** *(ISRO NRSC / MoES)*: Himalayan vs Peninsular river basins, dams, wetlands (Ramsar sites), and estuaries.
- **`climate-and-monsoon`** *(MoES / IMD)*: Köppen climate zones, rainfall belts, cyclone-prone coasts, and Western Ghats microclimates.
- **`wildlife-and-national-parks`** *(MoEFCC)*: Biosphere reserves, tiger reserves, bird sanctuaries, and endemic biodiversity hotspots.

### 5. Languages, Scripts & Knowledge (`time-series` or `evergreen`)
- **`languages-and-dialects`** *(time-series across years)*: Language families (Indo-Aryan, Dravidian, Austroasiatic, Tibeto-Burman), endangered languages, and script distribution (Devanagari, Tamil, Kannada, Telugu, Malayalam, Bengali-Assamese, Gurmukhi, Odia, Gujarati, Perso-Arabic).
- **`literature-and-folklore`**: Regional epics, Sangam poetry, Bhakti/Sufi poets, and oral folk-tale hubs (linked directly to `StoryInfographic`).

### 6. Historical Eras & Polities (`time-series`)
- **Baseline & Expandable Eras**: Historical/modern `polities-<year>` snapshots (`1947`, `1956`, `1857`, `1700`, `1000 CE`, `300 CE`, `250 BCE`, `2026`).
