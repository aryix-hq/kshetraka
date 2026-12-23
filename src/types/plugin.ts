export type OpenLicenseCode =
  | "CC0-1.0"
  | "CC-BY-4.0"
  | "CC-BY-SA-4.0"
  | "GODL-India";

export interface LicenseMetadata {
  licenseCode: OpenLicenseCode;
  licenseUrl: string;
  attribution: string;
  shareAlikeRequired: boolean;
}

export type SourceTier =
  | "tier-1-academic"
  | "tier-1-primary"
  | "tier-2-open-data";

export type ConfidenceLevel = "high" | "medium" | "disputed";

export type ReviewStatus = "community" | "curated" | "expert-reviewed";

export interface SourceWork {
  sourceId: string;
  tier: SourceTier;
  title: string;
  author: string;
  publication: string;
  year?: number;
  url?: string;
}

export interface SourceCitation {
  sourceId: string;
  pageOrSection?: string;
  url?: string;
  confidence: ConfidenceLevel;
  note?: string;
}

export interface MediaAsset {
  url: string;
  caption: string;
  creator: string;
  license: LicenseMetadata;
  sourceUrl: string;
}

export interface RegionIndexEntry {
  regionId: string;
  name: string;
  stateCode: string;
  stateName: string;
  centroid: [number, number];
  areaSqKm: number;
  displayHint?: "standard" | "point-marker-below-zoom";
  aliases: string[];
}

export interface ScopedAliasEntry {
  alias: string;
  stateHint?: string;
  validFrom?: number;
  validTo?: number;
  regionIds: string[];
}

export interface RegionsIndexFile {
  version: string;
  baseMapLicense: LicenseMetadata;
  regions: Record<string, RegionIndexEntry>;
  scopedAliases: ScopedAliasEntry[];
}

export type SovereigntyStatus =
  | "direct"
  | "princely-merger"
  | "protectorate"
  | "tributary"
  | "enclave"
  | "disputed";

export interface PolityDefinition {
  polityId: string;
  name: string;
  category: string;
  sovereignPower?: string;
  paletteToken: string;
  capital?: string;
}

export interface TemporalRegionSlice {
  polityId: string;
  sovereigntyStatus: SovereigntyStatus;
  rulingEntity: string;
  areaShareBps: number;
  areaSqKm?: number;
  transitionNote?: string;
  reviewStatus?: ReviewStatus;
  editorialNote?: string;
  keywords?: string[];
  storyIds?: string[];
  sources: SourceCitation[];
}

export interface TemporalDataset {
  year: number;
  snapshotDate: string;
  eraLabel: string;
  geoScope: "republic-india" | "subcontinent-macro";
  coverageMode: "complete" | "partial";
  polities: Record<string, PolityDefinition>;
  stateDefaults?: Record<string, TemporalRegionSlice[]>;
  records: Record<string, TemporalRegionSlice[]>;
}

export interface CulturalCategory {
  categoryId: string;
  label: string;
  paletteToken: string;
}

export interface CulturalRegionRecord<TDetails = Record<string, unknown>> {
  regionId: string;
  primaryCategoryId: string;
  summary: string;
  tags: string[];
  keywords?: string[];
  details: TDetails;
  reviewStatus?: ReviewStatus;
  editorialNote?: string;
  media?: MediaAsset[];
  storyIds?: string[];
  sources: SourceCitation[];
}

export interface RiverCourse {
  name: string;
  categoryId: string;
  waypoints?: string[];
  points?: [number, number][];
}

export interface CulturalDataset<TDetails = Record<string, unknown>> {
  coverageMode: "complete" | "partial";
  year?: number;
  snapshotDate?: string;
  categories: Record<string, CulturalCategory>;
  riverCourses?: RiverCourse[];
  stateDefaults?: Record<string, Omit<CulturalRegionRecord<TDetails>, "regionId">>;
  records: Record<string, CulturalRegionRecord<TDetails>>;
}

export type CardLayoutType =
  | "temporal-polity"
  | "thematic-languages"
  | "thematic-food"
  | "thematic-crops"
  | "thematic-landmarks"
  | "thematic-kv";

export type TemporalMode = "evergreen" | "time-series";

export interface PluginManifest {
  id: string;
  domain: string;
  temporalMode: TemporalMode;
  name: string;
  description: string;
  year?: number;
  snapshotDate?: string;
  cardLayout: CardLayoutType;
  reviewStatus?: ReviewStatus;
  lastVerifiedAt?: string;
  editorialNote?: string;
  keywords?: string[];
  licenseMetadata: LicenseMetadata;
  sources: SourceCitation[];
}

export interface PluginsCatalogFile {
  version: string;
  generatedAt: string;
  plugins: Array<PluginManifest & { dataUrl: string; recordCount: number }>;
}

export interface RegionPaint {
  primaryColor: string;
  secondaryColor?: string;
  pattern: "solid" | "hatched" | "split";
}

export type SearchEntryKind =
  | "region"
  | "polity"
  | "theme-record"
  | "story"
  | "year";

export interface SearchIndexEntry {
  id: string;
  kind: SearchEntryKind;
  title: string;
  subtitle: string;
  keywords: string[];
  targetRegionId?: string;
  targetStateCode?: string;
  targetStateName?: string;
  targetPluginId?: string;
  targetStoryId?: string;
  targetYear?: number;
}

export type NarrativeKind = "history" | "folklore" | "mixed";

export interface StoryTimelineStep {
  eraLabel: string;
  title: string;
  summary: string;
}

export interface AudioTrack {
  locale: string;
  languageLabel: string;
  audioUrl?: string;
  fallbackAudioUrl?: string;
  transcriptUrl?: string;
  ttsEngine?: string;
  durationSec?: number;
}

export interface StoryInfographic {
  storyId: string;
  regionId: string;
  domain: string;
  title: string;
  narrativeKind: NarrativeKind;
  keywords?: string[];
  keyFacts: Array<{ label: string; value: string }>;
  timelineSteps: StoryTimelineStep[];
  folkloreCallout?: {
    label: string;
    summary: string;
  };
  audio?: {
    defaultLocale: string;
    tracks: AudioTrack[];
  };
  licenseMetadata: LicenseMetadata;
  sources: SourceCitation[];
}
