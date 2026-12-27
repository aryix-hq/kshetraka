# Contributing to Project Kshetraka Atlas

Thank you for contributing to **Kshetraka Atlas** (`https://github.com/aryix-hq/kshetraka`), an open-source visual wiki and encyclopedia of India!

Full contributor guidelines, plugin templates, and source-citation standards live in [`wiki/CONTRIBUTION_GUIDE.md`](./wiki/CONTRIBUTION_GUIDE.md).

## Quick PR Checklist

1. **Branching**: Work on `feat/<topic>`, `data/<year-or-theme>`, or `fix/<issue>` — never commit directly to `main`.
2. **Core Isolation**: Do not modify `src/core/` when adding a new year or thematic dataset; place all data and rendering logic inside `src/plugins/`.
3. **Canonical `region_id`**: All records must map to valid IDs in `public/geo/regions-index.json`.
4. **Open Licensing**: Code is `CC0 1.0`; data/media must be `CC0 1.0`, `CC BY 4.0`, or `CC BY-SA 4.0` (zero `CC BY-NC` or unattributed assets).
5. **Scholarly Citations**: Every historical/cultural entry must include at least one `SourceCitation` (see [`wiki/CONTRIBUTION_GUIDE.md`](./wiki/CONTRIBUTION_GUIDE.md) and [`wiki/DATA_SCHEMA.md`](./wiki/DATA_SCHEMA.md)).
6. **Study Notes & Print-to-PDF (Required for New Plugins)**: Generate reviewed Study Notes under `src/data/study-notes/<pluginId>__<slug>.json` (using the reusable universal `n8n` workflow template) with verified `regionId` mapping, `liveMapUrl`, `folkloreTraditions.isHistoricalFact: false` disclaimer, 3 Prelims MCQs, 1 Mains prompt, >= 2 HTTPS sources, and >= 1 external video reference (preferring UNESCO, Sansad TV, NCERT/NPTEL, ASI, History TV18, The EPIC Channel, Discovery Channel India).
7. **Automated Gates**: Ensure all checks pass before submitting your PR:
   ```bash
   npm run verify:schema
   npm run verify:licenses
   npm run verify:sources
   npm run verify:notes
   npm run build
   ```
