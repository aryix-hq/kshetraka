# Kshetraka Atlas

An open-source, modular **Open Knowledge Atlas of India** — an interconnected, time-aware geographic knowledge system for culture, art forms, languages, elections, earth sciences, and historical eras (`300 CE → 2026`) on an Albers Equal-Area Canvas 2D map hosted on Cloudflare Edge.

- **Live Atlas**: [`https://www.kshetraka.in`](https://www.kshetraka.in)
- **MCP Endpoint & Guide**: [`/mcp`](https://www.kshetraka.in/mcp) · `https://www.kshetraka.in/api/mcp`
- **Repository**: [`https://github.com/aryix-hq/kshetraka`](https://github.com/aryix-hq/kshetraka)
- **Operating Entity**: **[ARYIX](https://www.aryix.co.in/)**
- **Contact**: `contact@aryix.co.in`

---

## Key Features

- **Clean Blank-Canvas Entry (`/`)**: Opens on modern India district boundaries with zero clutter. Load datasets on demand; time-series controls appear **only** when a time-varying dataset is active.
- **Pure-Data JSON Plugins**: Add new regional datasets (`manifest.json` + `data.json`, zero TypeScript/React code required) under `src/plugins/`. Supports both `evergreen` (e.g., `art-forms`, `stones-and-rocks`) and `time-series` (e.g., `polities`, `languages`) modes.
- **Unified Indexed Search (`⌘K`)**: Instant client-side search across districts, historical aliases, polities, and themes.
- **Colorblind-Safe Archival Cartography**: 12 qualitative tokens (`Okabe-Ito` / `Paul Tol`), Dark (`Archival Obsidian`) & Light (`Archival Vellum`) themes, and `>= 44×44px` touch targets across desktop, tablet, and mobile.
- **Automated Verification Gates**: Every PR is verified by `verify:schema`, `verify:licenses`, `verify:sources`, `verify:geo`, `verify:elections`, `verify:completeness`, `verify:bundle`, and Playwright E2E tests.
- **Open-Data Infrastructure (`/api/mcp`)**: Stateless JSON-RPC 2.0 Model Context Protocol endpoint so educators, researchers, and AI applications can query Kshetraka datasets directly under `CC BY 4.0`.

---

## Contribute Without Writing Code

Historians, geographers, linguists, and researchers can contribute directly via GitHub Issue templates:
- [Submit a District Correction or Record](https://github.com/aryix-hq/kshetraka/issues/new?template=data-correction.yml)
- [Propose a New Dataset Plugin (`good first issue`)](https://github.com/aryix-hq/kshetraka/issues/new?template=dataset-submission.yml)
- [Report a Bug](https://github.com/aryix-hq/kshetraka/issues/new?template=bug-report.yml)
- [Security Policy (`SECURITY.md`)](./SECURITY.md)

---

## Quick Start

```bash
# Requires Node.js 22+
# Install dependencies
npm install

# Start local development server (builds catalog & search index first)
npm run dev

# Run all type, schema, license, source, geo, and bundle checks
npm run verify:all
```

---

## Public Wiki & Documentation

- [Formal Data Schema (`v2.2`)](./wiki/DATA_SCHEMA.md)
- [Domain Models](./wiki/DOMAIN_MODELS.md)
- [Deployment Guide](./wiki/DEPLOYMENT.md)
- [Features & Use Cases](./wiki/FEATURES_AND_USE_CASES.md)
- [Phased Dataset Roadmap](./wiki/DATASET_ROADMAP.md)
- [Design & Layout Guidelines](./wiki/DESIGN_AND_LAYOUT.md)
- [Contribution Guide](./CONTRIBUTING.md) & [Wiki Contribution Guide](./wiki/CONTRIBUTION_GUIDE.md)

---

## Licensing

See the full artifact-by-artifact breakdown in [`LICENSES.md`](./LICENSES.md) and upstream base-layer attributions in [`ATTRIBUTION.md`](./ATTRIBUTION.md):
- **Code, Schemas & Docs**: [`CC0 1.0 Universal`](./LICENSE-CODE-CC0.txt)
- **Curated Datasets**: [`CC BY 4.0`](./LICENSE-DATA-CC-BY.txt) (or `GODL-India` where applicable)
- **Isolated Media**: `CC BY-SA 4.0` / `CC BY 4.0` / `CC0 1.0` (`CC BY-NC` excluded)
