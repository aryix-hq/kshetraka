# Kshetraka Atlas — 360° Pre-Phase 3 QA Assessment

> **Assessment Date:** 2026-12-14  
> **Target Environment:** `https://www.kshetraka.in/` (Cloudflare Workers Static Assets) & `feat/phase-2a-timeline-and-seo`  
> **Gate Outcome:** **PASS WITH ACTION ITEMS** (2 production image blockers fixed; Wave 2/3 enrichment queued in Phase 3)

---

## 1. Executive Summary

A full 360° review was performed across live production (`https://www.kshetraka.in/`), security headers, data completeness, audio/media pipelines, UI/UX ergonomics, and bundle budgets prior to starting **Phase 3** (Earth Sciences, Daily Quiz, and MCP Server).

### Critical Defects Found & Fixed During Audit

| ID | Severity | Area | Root Cause | Resolution |
| :--- | :--- | :--- | :--- | :--- |
| **DEF-PROD-01** | **Critical** | `public/_headers` (CSP) | `img-src` only allowed `https://upload.wikimedia.org`, while Wikipedia REST API thumbnails now resolve to `https://thumb.wikimedia.org`. **All 49 Wikimedia images were blocked in production.** | Updated `img-src` in `public/_headers` to `https://*.wikimedia.org` + `https://archive.org` + `https://*.archive.org`. |
| **DEF-PROD-02** | **High** | `StoryRail.tsx` & `CardRenderer.tsx` | `<figure>` lacked a `key={mediaId}` prop, so when Card 1's image triggered `onError` (`display: none`), React reused the hidden `<figure>` DOM node on all subsequent cards. Added `referrerPolicy="no-referrer"` + `key`. | Added `key={activeStopMedia.mediaId}` / `key={heroMedia.mediaId}` and `referrerPolicy="no-referrer"`. |

---

## 2. 360° Dimension Assessment

### A. Security, Privacy & Compliance
- **CSP & Transport Headers (`public/_headers`):** `frame-ancestors 'none'`, `object-src 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, `Referrer-Policy: strict-origin-when-cross-origin`, and `upgrade-insecure-requests` active.
- **XSS & Secret Hygiene:** Scan across `src/`, `scripts/`, `automation/`, `index.html`, and `wrangler.toml` confirmed **0** `dangerouslySetInnerHTML`, `innerHTML`, `eval()`, `new Function()`, or hardcoded API keys.
- **Open Licensing (`verify:licenses`):** `23` plugins and `49` record media assets strictly validated against `CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, and `GODL-India`. Non-free platforms (iStock, Pinterest) are excluded by policy.
- **n8n Ingestion Safety:** External fetched text is stripped and wrapped in `<<<UNTRUSTED_EXTERNAL_INPUT>>>` delimiters before Ollama extraction, followed by banned-string & schema guards.
- **Branding:** `ARYIX` hyperlinked to `https://www.aryix.co.in/` with zero `CIN` or `(OPC) PRIVATE LIMITED` strings in UI/metadata.

### B. Data Completeness & Media Coverage (`verify:completeness`)

| Domain | States/UTs (`stateDefaults`) | District `records` | Verified CC Images | Pre-rendered Audio (`Rishi en_IN`) | Status |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`polities` (17 eras: 1947–2026)** | 36 / 36 each | 0–12 per era | 0 | 17 chronicle clips | **Complete** |
| **`food`** | 36 / 36 | **64** | **30** | 64 + 4 curated | **Complete (`qa:food` 100%)** |
| **`landmarks`** | 0 (`partial`) | **25** | **19** | 25 | **Strong (expand to 36 states in Phase 3)** |
| **`art-forms`** | 0 (`partial`) | 16 | 0 | 16 | **Needs CC images & `stateDefaults` (Phase 3)** |
| **`rivers`** | 36 / 36 | 8 (+23 river courses) | 0 | 8 | **Needs CC images (Phase 3)** |
| **`crops`** | 36 / 36 | 6 | 0 | 6 | **Needs more district records + CC images (Phase 3)** |
| **`languages-2011`** | 36 / 36 | 0 | 0 | 3 (curated stops) | **Needs district records (Phase 3)** |

### C. Audio & Storytelling Pipeline
- **Audio Assets:** `141` pre-rendered `.m4a` clips (`9.7 MB` total, `64k` AAC, verified `HTTP 200` `audio/mp4` on `kshetraka.in`).
- **Playback Reliability:** Single unlocked `HTMLAudioElement` in `StoryRail.tsx` prevents browser autoplay blocks when skipping stops (`Next →`, `Prev`, `←`/`→`), and `AudioListenBar.tsx` only cancels speech when it initiated playback.
- **Phase 3 Upgrade Target:** Upgrade `scripts/generate-tts.py` from macOS `Rishi` (`en_IN`) to **Kokoro-82M** + **AI4Bharat IndicTTS** for neural multilingual narration.

### D. Performance, Bundle & SEO
- **JS Bundle:** `104.5 KB` gzipped total JS (`verify:bundle` ceiling: `350 KB`).
- **Search & Catalog Scaling:** `search-core.json` is `108.1 KB` raw (`664` core entries + `7` lazy domain shards); `atlas-index.json` + domain manifest shards keep `100+` dataset scaling fast.
- **SSG & SEO:** `29` flat HTML shells + `sitemap-index.xml` + `/llms.txt` generated at build time.
- **Cache Control:** `/assets/*` immutable (`1 yr`), `/data/*` `max-age=300, stale-while-revalidate=86400`, `/audio/*` `max-age=86400`.

### E. UI/UX & Known Minor Improvements (Queued for Phase 3)
1. **Expand `art-forms`, `crops`, `rivers`, & `languages` via `n8n` + `fetch-media.mjs`** so every domain matches `food` & `landmarks` depth and image richness.
2. **Generalize `qa-food-story.ts` into `qa-themes.ts`** inside `npm run verify:all` to enforce summary punctuation, audio coverage, and media checks across all theme plugins.
3. **Remove Legacy `src/core/LayerSwitcher.tsx`** (superseded by `AtlasBrowser.tsx`).
4. **Live Chrome DevTools E2E Pass:** Run Playwright/Chrome visual verification across `390×844`, `768×1024`, and `1440×900` once Chrome remote debugging or Playwright CI is enabled.
