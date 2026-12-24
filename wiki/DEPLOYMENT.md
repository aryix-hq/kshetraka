# Deployment & Cloudflare Operations Runbook

> **Custodian**: DevOps & Platform Lead  
> **Repository**: `https://github.com/aryix-hq/kshetraka`  
> **Status**: Living Deployment Specification (v2.3 — aligned with `wrangler.toml`)  
> **Target Platform**: Cloudflare Workers with Static Assets (`[assets]`) + Cloudflare R2 (`kshetraka`)

---

## 1. Hosting Strategy: Cloudflare Workers + Static Assets + R2

| Layer | Cloudflare Service | Status | Purpose |
| :--- | :--- | :--- | :--- |
| **Static Frontend & TopoJSON** | **Workers Static Assets (`[assets]`)** | **Live** | Serves Vite React bundle (`./dist`), `india-regions.topo.json`, and generated JSON/SSG shells with `html_handling = "drop-trailing-slash"`. |
| **PR Previews** | **Workers Previews (`[previews]`)** | **Configured** | Branch preview deployments for PR review. |
| **MCP & Media Proxy APIs** | **Cloudflare Worker (`functions/worker.ts`)** | **Live** | Routes `/api/*` first (`run_worker_first = ["/api/*"]`): stateless Streamable HTTP MCP (`/api/mcp`) and R2 media proxy (`/api/media/*`). |
| **Media Assets** | **Cloudflare R2 (`MEDIA_BUCKET = "kshetraka"`)** | **Live** | Content-addressed `.m4a` audio narration clips and future mirrored media. |
| **Quiz & Corrections Storage** | **Cloudflare D1 (`DB`)** | **Planned** | Commented out in `wrangler.toml`. Today, quiz streaks use `localStorage` and corrections open a pre-filled GitHub issue template (`/api/quiz/submit` and `/api/correct-data` are not yet implemented). |
| **Analytics & Consent** | **GTM (`GTM-PZWKHGGG`) Consent Mode v2** | **Live (denied default)** | `public/gtm-init.js` sets all Consent Mode v2 storage keys to `"denied"`. No Cookiebot CMP script is currently loaded. |

---

## 2. Local Development & Preview Commands

```bash
# 1. Install dependencies (Node.js 22+ required)
npm install

# 2. Run local dev server
npm run dev

# 3. Run all verification gates, build, and bundle checks
npm run verify:all
npm run qa:themes

# 4. Run Playwright E2E tests
npm run test:e2e

# 5. Local Cloudflare Worker preview via Wrangler
npx wrangler dev
```

---

## 3. Production Cutover & Instant Rollback

- **Pre-Deploy Gates**: GitHub Actions runs `verify:schema`, `verify:licenses`, `verify:sources`, TypeScript strict check, and `npm run build` before Cloudflare Pages publishes `dist/`.
- **Zero-Downtime Cutover**: Cloudflare Pages deploys immutable atomic snapshots; DNS switches only after all checks pass.
- **Sub-60-Second Rollback**: Use the Cloudflare Pages Dashboard ("Rollback to this deployment") or `git revert` on `main` to restore the previous immutable snapshot in under 60 seconds.

---

## 4. Hybrid Dataset & Media Storage Model (GitHub + Cloudflare Pages / R2)

Kshetraka uses a **Hybrid Storage & Distribution Model** combining GitHub's peer-review workflow with Cloudflare's edge scale:

| Layer | Where It Lives | Why |
| :--- | :--- | :--- |
| **Source of Truth (Text/JSON)** | **GitHub** (`src/plugins/`, `src/data/sources.json`, `stories/*.json`) | Line-by-line PR diffs, `CODEOWNERS` review for disputed records, full Git audit trail, and automated `verify:*` CI gates. |
| **App, Core Geo & Catalogs** | **Cloudflare Pages** (`dist/`, `.topo.json`, `plugins-catalog.<hash>.json`, `search-index.<hash>.json`) | Unlimited free bandwidth, Brotli compression, immutable edge caching (`_headers`), and automatic PR previews. |
| **Heavy Media & Large Shards (Phase 2B+)** | **Cloudflare R2** (`media.<domain>`) | Content-addressed `.webm` Opus + `.m4a` AAC audio, mirrored landmark images (no `.svg`/`.html`), and large Wave 4 shards behind Zone Cache Rules (Ignore Query String) & `GET`/`HEAD` `Range` CORS (`ExposeHeaders`). |

---

## 5. Security Headers, Edge WAF & CI/CD Hardening

- **`public/_headers`**: Enforces strict `Content-Security-Policy` (build-time `sha256` hash for zero-FOUC theme script, zero `'unsafe-inline'` scripts, `frame-ancestors 'none'`, `object-src 'none'`; when GA4/Cookiebot env IDs are configured, explicitly allowlists `https://www.googletagmanager.com`, `https://www.google-analytics.com`, `https://consent.cookiebot.com`, and `https://consentcdn.cookiebot.com`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `HSTS`.
- **Analytics & Search Console Provision (Env Vars)**: `VITE_GA_MEASUREMENT_ID`, `VITE_COOKIEBOT_CBID`, and `VITE_GSC_VERIFICATION` are wired as build-time placeholders (no-op when unset; activate Consent Mode v2 + GSC verification once provisioned).
- **`public/_routes.json`**: Locked to `{"version": 1, "include": ["/api/*"], "exclude": []}` (verified in `verify:bundle`).
- **Edge WAF & Turnstile**: Rate-limit `POST /api/quiz/submit`, `POST /api/correct-data`, and `POST /api/mcp` at Cloudflare Zone Edge before Worker invocation; validate Turnstile tokens fail-closed with per-endpoint `action`.
- **GitHub Actions Hygiene**: Run `verify:*` strictly on `pull_request` (`permissions: contents: read`, `npm ci --ignore-scripts`, 40-char SHA-pinned Actions, zero `pull_request_target` untrusted checkouts).
