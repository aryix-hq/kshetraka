# Security Policy

## Supported Versions

Only the latest deployed release on the `main` branch (`https://www.kshetraka.in`) receives security fixes.

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Report vulnerabilities privately to:
- **Email**: [contact@aryix.co.in](mailto:contact@aryix.co.in)
- **Subject**: `[SECURITY] Kshetraka Atlas — <short summary>`

Please include:
1. Affected URL, route, API endpoint, or file path.
2. Steps to reproduce or a minimal, non-destructive proof of concept.
3. Expected vs. actual behavior and potential impact.

## Response SLA

- **Acknowledgment**: Within 3 business days.
- **Triage & severity assessment**: Within 7 business days.
- **Fix / mitigation target**: Within 14 days for high/critical issues, or next scheduled release for low/medium issues.

## Scope & Key Trust Boundaries

- **Static client app & dataset build pipeline**: All plugin JSON files under `src/plugins/` must remain strictly data-only (no executable JS/TS code), validated by Zod (`npm run verify:schema`), source/license checks, and strict CSP (`public/_headers`).
- **Remote MCP endpoint (`/api/mcp`)**: Stateless JSON-RPC 2.0 (`functions/api/mcp.ts`) with an `8 KB` payload cap, batch-array rejection, and `regionId` regex validation.
- **Privacy (DPDP Act, 2023)**: Kshetraka stores zero user PII and sets no tracking cookies by default.

## Out of Scope

- Rate-limiting or DDoS stress testing against live production infrastructure.
- Vulnerabilities requiring physical device access or unsupported browsers.
- Missing optional third-party headers on external media hosts (e.g., Wikimedia Commons).
