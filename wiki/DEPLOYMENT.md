# Deployment & Cloudflare Operations Runbook

> **Custodian**: DevOps & Platform Lead  
> **Repository**: `https://github.com/aryix-hq/kshetraka`  
> **Status**: Living Deployment Specification (v2.2)  
> **Target Platform**: Cloudflare Pages + Cloudflare D1 + Cloudflare R2 (`media.<domain>`)

---

## 1. Hosting Strategy: Cloudflare-First ($0 Free Tier Baseline)

| Layer | Cloudflare Service | Purpose | Cost |
| :--- | :--- | :--- | :--- |
| **Static Frontend & TopoJSON** | **Cloudflare Pages** | Serves Vite React bundle + `india-regions.topojson` with Brotli compression & global edge caching | ₹0 / $0 |
| **PR Previews** | **Cloudflare Pages Previews** | Automatic immutable preview URL (`<branch>.kshetraka.pages.dev`) on every GitHub PR | ₹0 / $0 |
| **Daily Quiz & MCP APIs (Phase 3/4)** | **Cloudflare Pages Functions + D1 (FTS5)** | Atomic SQL counters (`/api/quiz/submit`), zero-login correction queue, and stateless Streamable HTTP MCP (`/api/mcp`). Daily quiz reads are 100% static (`0` Worker calls). | ₹0 / $0 |
| **Media Assets (Phase 2B+)** | **Cloudflare R2 (`media.<domain>`)** | Content-addressed `.webm` Opus + `.m4a` AAC audio, landmark thumbnails, and large Wave 4 shards behind explicit Zone Cache Rules & `Range` CORS (`ExposeHeaders`). | ₹0 / $0 (10 GB free) |
| **Telemetry** | **Cloudflare Web Analytics** | Cookieless, DPDP 2023 compliant traffic analytics | ₹0 / $0 |

---

## 2. Local Development & Preview Commands

```bash
# 1. Install dependencies
npm install

# 2. Run local dev server
npm run dev

# 3. Run all 5 mandatory pre-PR verification gates
npm run verify:schema
npm run verify:licenses
npm run verify:sources
npm run verify:geo
npm run verify:bundle
npm run build

# 4. Local Cloudflare Pages / Workers preview via Wrangler
npx wrangler pages dev dist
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
