# Licensing Matrix — Kshetraka Atlas

Kshetraka Atlas separates licensing by artifact type so contributors, educators, researchers, and downstream developers know the exact rights and attribution requirements for each part of the repository.

| Material | Repository Paths | License | Attribution / Notes |
| :--- | :--- | :--- | :--- |
| **Application Code & Tooling** | `src/` (non-data), `functions/`, `scripts/`, `e2e/` | [`CC0 1.0 Universal`](./LICENSE-CODE-CC0.txt) | Public domain dedication. *(Note: moving software code to OSI-approved `MIT` is under consideration before major external code contributions.)* |
| **JSON Schemas & Technical Docs** | `src/types/`, `wiki/` | [`CC0 1.0 Universal`](./LICENSE-CODE-CC0.txt) | Supersedes any ambiguous wording about schemas in `LICENSE-DATA-CC-BY.txt`. |
| **Curated Datasets & Source Registry** | `src/plugins/**/*.json`, `src/data/sources.json`, `public/data/` | [`CC BY 4.0`](./LICENSE-DATA-CC-BY.txt) (or `GODL-India` where specified) | Attribute **Kshetraka Atlas (ARYIX)** and preserve upstream `sources[]` citations. |
| **Third-Party Images & Media** | External URLs referenced in `media[]` | Original upstream license (`CC BY-SA 4.0`, `CC BY 4.0`, or `CC0 1.0`) | Every image requires creator, source URL, caption, and license in plugin JSON. `CC BY-NC` assets are excluded. |
| **Synthetic Narration Audio** | `public/audio/stories/*.m4a` | Derived from `CC BY 4.0` scripts (`Kokoro-82M` Apache-2.0 TTS) | Generated locally from curated dataset summaries; attribute Kshetraka Atlas. |
| **Trademarks & Brand Assets** | `Kshetraka`, `ARYIX` wordmarks & logos | All rights reserved | Not covered by open-data or code licenses. Contact `contact@aryix.co.in` for permission. |

*This matrix is provided for project clarity and does not constitute formal legal advice.*
