# Kshetraka Atlas — Open-Source Contribution Guide (v2.1)

Welcome to **Project Kshetraka Atlas** (`https://github.com/aryix-hq/kshetraka`)! We welcome historians, cartographers, researchers, and developers to expand our open-source atlas of India.

---

## 1. Zero-Code & Pure-Data Contributions

You **do not** need to write React or TypeScript to contribute historical or cultural data:
- **Browser-Only (No Git/Node Required)**: Use our GitHub Issue Form (*"Submit District Correction / New Year Record"*) to submit a district name, year, polity, and source citation.
- **CSV / Spreadsheet Import**: Fill out our CSV template and convert it using `npm run import:csv`.
- **Pure-Data JSON Plugins**: Every year (`src/plugins/years/<year>/`) and theme (`src/plugins/themes/<slug>/`) consists **only** of `manifest.json` + `data.json`—no `.ts`/`.tsx` code required. Run `npm run new:plugin` to scaffold a new plugin.

---

## 2. Licensing & Clean-Room Authorship Rules (Strict)

- **Code & Schemas**: `CC0 1.0 Universal`
- **Curated Datasets**: `CC BY 4.0`, `CC0 1.0`, or `GODL-India` (with mandatory upstream agency attribution)
- **Media Assets**: `CC0 1.0`, `CC BY 4.0`, or `CC BY-SA 4.0` (raster images only—no `.svg`, mirrored to R2 `media.<domain>` or `/data/media/`, full TASL `creator`/`caption`/`sourceUrl`, `shareAlikeRequired: true` for `CC BY-SA 4.0`; verified on every `records[].media[]` by `verify:licenses`).

> [!CAUTION]
> **Blocked Licenses & Copy-Paste**:
> - `CC BY-NC`, `CC BY-ND`, and copyrighted textbook/website assets are **rejected** by `npm run verify:licenses`.
> - **Clean-Room Authorship**: Never copy prose, diagrams, or geometry verbatim from third-party websites or copyrighted textbooks. Author all summaries clean-room from **official agency datasets (GSI, Survey of India, ISRO NRSC, MoES, State/UT GIS) and Tier 1 primary/academic facts**.
> - **Contributor License Grant (DCO)**: Every PR (`Signed-off-by` / PR checkbox) and `/correct-data` submission requires an affirmative grant licensing code under `CC0 1.0` and data under `CC BY 4.0`.

---

## 3. Sovereign Map Law, Dispute Resolution & Editorial Neutrality

1. **Survey of India External Boundary Lock**: Modern `objects.externalBoundary` is locked to official Survey of India boundaries and exempt from lossy simplification or community PR modification.
2. **Historical Scope Only**: `sovereigntyStatus: "disputed"` and NPOV notes apply **strictly** to historical pre-1956 transitions (e.g., princely enclaves/accession), never to modern Indian external borders.
3. **Conflicting Historical Sources**: Keep **both** Tier 1 `SourceCitation` entries, set `confidence: "disputed"`, and write a neutral 1–2 sentence `note`.
4. **CI Path-Lock (`CODEOWNERS`)**: Non-`CODEOWNERS` PRs may only modify `src/plugins/**`, `src/data/sources.json`, or `public/data/stories/**` (zero `.ts`/`.tsx`/`.js` files allowed in `src/plugins/`).

---

## 4. Pre-PR Automated Verification Gates

Before opening a Pull Request targeting `main` (direct pushes to `main` are blocked), run:
```bash
npm run verify:schema
npm run verify:licenses
npm run verify:sources
npm run verify:geo
npm run verify:bundle
npm run build
```
Cloudflare Pages will automatically generate an immutable preview URL on your PR for visual verification.
