# Kshetraka Atlas

An open-source, modular, interactive **visual wiki and encyclopedia of India** — mapping regional culture, art forms, languages, earth sciences, and historical eras on an Albers Equal-Area Canvas 2D map hosted on Cloudflare Edge.

- **Repository**: [`https://github.com/aryix-hq/kshetraka`](https://github.com/aryix-hq/kshetraka)
- **Operating Entity**: **ARYIX (OPC) PRIVATE LIMITED** (CIN: `U70200KA2025OPC206792`, RoC Bangalore, Karnataka, India)
- **Contact**: `contact@aryix.co.in`

---

## Key Features

- **Clean Blank-Canvas Entry (`/`)**: Opens on modern India district boundaries with zero clutter. Load datasets on demand; time-series controls appear **only** when a time-varying dataset is active.
- **Pure-Data JSON Plugins**: Add new regional datasets (`manifest.json` + `data.json`, zero TypeScript/React code required) under `src/plugins/`. Supports both `evergreen` (e.g., `art-forms`, `stones-and-rocks`) and `time-series` (e.g., `polities`, `languages`) modes.
- **Unified Indexed Search (`⌘K`)**: Instant client-side search across districts, historical aliases, polities, and themes.
- **Colorblind-Safe Archival Cartography**: 12 qualitative tokens (`Okabe-Ito` / `Paul Tol`), Dark (`Archival Obsidian`) & Light (`Archival Vellum`) themes, and `>= 44×44px` touch targets across desktop, tablet, and mobile.
- **Automated Verification Gates**: Every PR is verified by `verify:schema`, `verify:licenses`, `verify:sources`, `verify:geo`, and `verify:bundle`.

---

## Quick Start

```bash
# Install dependencies
npm install

# Start local development server (builds catalog & search index first)
npm run dev

# Run all type, schema, license, source, geo, and bundle checks
npm run verify:all
```

---

## Public Wiki & Documentation

- [Architecture & Technical Specs](./wiki/ARCHITECTURE.md)
- [Formal Data Schema (`v2.2`)](./wiki/DATA_SCHEMA.md)
- [Features & Use Cases](./wiki/FEATURES_AND_USE_CASES.md)
- [Phased Dataset Roadmap](./wiki/DATASET_ROADMAP.md)
- [Design & Layout Guidelines](./wiki/DESIGN_AND_LAYOUT.md)
- [Contribution Guide](./CONTRIBUTING.md) & [Wiki Contribution Guide](./wiki/CONTRIBUTION_GUIDE.md)

---

## Licensing

- **Code & Schemas**: [`CC0 1.0 Universal`](./LICENSE-CODE-CC0.txt)
- **Curated Datasets**: [`CC BY 4.0`](./LICENSE-DATA-CC-BY.txt) (or `GODL-India` where applicable)
- **Isolated Media**: `CC BY-SA 4.0` / `CC BY 4.0` / `CC0 1.0` (`CC BY-NC` excluded)
