# Living Domain Models & Class Specifications: `kshetraka` (v2.1)

> **Custodian**: Architecture & Core Engineering  
> **Status**: Living Domain Specification (Synced with `DATA_SCHEMA.md` v2.1 & `ADR-001`)  
> **Companion Spec**: [`wiki/DATA_SCHEMA.md`](./DATA_SCHEMA.md)

---

## 1. Domain Model & Class Hierarchy

```mermaid
classDiagram
    direction TB

    class PluginManifest {
        +string id
        +string domain
        +TemporalMode temporalMode
        +string name
        +number? year
        +string? snapshotDate
        +CardLayoutType cardLayout
        +LicenseMetadata licenseMetadata
        +SourceCitation[] sources
    }

    class TemporalDataset {
        +number year
        +string snapshotDate
        +string eraLabel
        +string geoScope
        +string coverageMode
        +Map~string, PolityDefinition~ polities
        +Map~string, TemporalRegionSlice[]~ stateDefaults
        +Map~string, TemporalRegionSlice[]~ records
    }

    class TemporalRegionSlice {
        +string polityId
        +SovereigntyStatus sovereigntyStatus
        +string rulingEntity
        +number areaShareBps
        +number? areaSqKm
        +string? transitionNote
        +SourceCitation[] sources
    }

    class CulturalDataset {
        +string coverageMode
        +number? year
        +string? snapshotDate
        +Map~string, CulturalCategory~ categories
        +Map~string, CulturalRegionRecord~ records
    }

    class RegionIndexEntry {
        +string regionId
        +string name
        +string stateCode
        +number[] centroid
        +number areaSqKm
        +string? displayHint
        +string[] aliases
    }

    class SearchIndexEntry {
        +string id
        +SearchEntryKind kind
        +string title
        +string subtitle
        +string[] keywords
        +string? targetRegionId
        +string? targetPluginId
        +number? targetYear
    }

    class SourceCitation {
        +string sourceId
        +string? pageOrSection
        +string? url
        +ConfidenceLevel confidence
    }

    class LicenseMetadata {
        +OpenLicenseCode licenseCode
        +string licenseUrl
        +string attribution
        +boolean shareAlikeRequired
    }

    PluginManifest "1" *-- "1" LicenseMetadata
    PluginManifest "1" *-- "1..*" SourceCitation
    PluginManifest "1" --> "1" TemporalDataset : polities domain (time-series)
    PluginManifest "1" --> "1" CulturalDataset : cultural domains (evergreen or time-series)
    TemporalDataset "1" *-- "1..*" TemporalRegionSlice
    TemporalDataset ..> RegionIndexEntry : keys by regionId
    CulturalDataset ..> RegionIndexEntry : keys by regionId
    SearchIndexEntry ..> RegionIndexEntry : resolves to regionId
```

---

## 2. Core Domain Invariants

1. **Core-to-Plugin Isolation**: `src/core/` depends *only* on `PluginManifest`, `regions-index.json`, and `src/core/cards/`—never on concrete dataset files. Plugins are pure declarative JSON (`manifest.json` + `data.json`).
2. **Evergreen vs. Time-Series Clarity**: Plugins declare `temporalMode: "evergreen" | "time-series"`. `evergreen` domains (e.g., `art-forms`, `landmarks`) persist across all views without per-year duplication; `time-series` domains (e.g., `polities`, `languages`) bind to `year` + `snapshotDate`.
3. **Canonical `regionId` & Multi-Slice Integrity**: Every record keys by `regionId` (`camelCase`) present in `public/geo/regions-index.json`, and `TemporalRegionSlice[]` shares per `regionId` must sum to `10000` basis points (`100.00%`).
4. **Zero Uncited Claims & Open-License Purity**: Every record carries `SourceCitation[]` resolving to `src/data/sources.json`, and only `CC0-1.0`, `CC-BY-4.0`, and isolated `CC-BY-SA-4.0` media are permitted.
5. **Zero-PII Quiz State**: Daily Quiz streaks live strictly in browser `localStorage`; Cloudflare D1 stores only anonymous aggregate counts.
