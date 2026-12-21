import fs from "node:fs";
import path from "node:path";
import { geoAlbers } from "d3-geo";
import * as topojson from "topojson-client";
import { topology } from "topojson-server";
import type { Topology } from "topojson-specification";

interface CulturalData {
  categories: Record<string, { categoryId: string; label: string; paletteToken: string }>;
  stateDefaults?: Record<string, { primaryCategoryId: string; summary: string }>;
  records?: Record<string, { primaryCategoryId: string; summary: string }>;
}

const INDIAN_RIVER_NAMES = new Set([
  "ganges", "ganga", "yamuna", "brahmaputra", "indus", "sutlej", "beas", "ravi", "chenab", "jhelum",
  "godavari", "godävari", "krishna", "cauvery", "kaveri", "narmada", "tapi", "tapti",
  "mahanadi", "mahäna nadï", "chambal", "betwa", "son", "ghaghara", "gandak", "kosi",
  "tungabhadra", "indravati", "sabarmati", "mahi", "pennar", "periyar", "damodar", "luni",
  "parbati", "bhima", "manjira", "wainganga", "wardha", "subarnarekha", "brahmani", "lohit", "subansiri"
]);

function buildDissolvedDomainTopo(
  baseTopo: Topology,
  regionsIdx: Record<string, { stateCode: string }>,
  dataPath: string,
  outTopoPath: string,
  extraRivers?: GeoJSON.Feature[]
): Record<string, { name: string; stateName: string; categoryId: string; summary: string }> {
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8")) as CulturalData;
  const districtsObj = baseTopo.objects.districts;
  if (!districtsObj || districtsObj.type !== "GeometryCollection") {
    throw new Error("Invalid india-regions.topo.json");
  }

  const byCat: Record<string, typeof districtsObj.geometries> = {};
  for (const geom of districtsObj.geometries) {
    const rid = String(geom.id ?? (geom.properties as Record<string, unknown>)?.regionId ?? "");
    const sc = regionsIdx[rid]?.stateCode ?? rid.slice(0, 5);
    const normSc = sc === "IN-99" ? "IN-01" : sc;
    const catId =
      data.records?.[rid]?.primaryCategoryId ??
      data.stateDefaults?.[normSc]?.primaryCategoryId ??
      data.stateDefaults?.[sc]?.primaryCategoryId;
    if (!catId || !data.categories[catId]) continue;
    if (!byCat[catId]) byCat[catId] = [];
    byCat[catId].push(geom);
  }

  const features: GeoJSON.Feature[] = [];
  const meta: Record<string, { name: string; stateName: string; categoryId: string; summary: string }> = {};

  for (const [catId, geoms] of Object.entries(byCat)) {
    const merged = topojson.merge(baseTopo, geoms as Parameters<typeof topojson.merge>[1]);
    const cat = data.categories[catId];
    const regionId = `ZONE-${catId}`;
    features.push({
      type: "Feature",
      id: regionId,
      properties: { regionId, name: cat.label, stateName: "Scientific Zone", categoryId: catId },
      geometry: merged
    });
    meta[regionId] = {
      name: cat.label,
      stateName: `${geoms.length} districts`,
      categoryId: catId,
      summary: data.stateDefaults ? Object.values(data.stateDefaults).find((s) => s.primaryCategoryId === catId)?.summary ?? cat.label : cat.label
    };
  }

  const objectsInput: Record<string, GeoJSON.GeoJsonObject> = {
    constituencies: { type: "FeatureCollection", features } as unknown as GeoJSON.GeoJsonObject
  };
  if (extraRivers && extraRivers.length > 0) {
    objectsInput.rivers = { type: "FeatureCollection", features: extraRivers } as unknown as GeoJSON.GeoJsonObject;
  }

  const outTopo = topology(objectsInput, 3e3);
  fs.writeFileSync(outTopoPath, JSON.stringify(outTopo));
  const kb = (fs.statSync(outTopoPath).size / 1024).toFixed(1);
  console.log(`build-domain-geo: ${path.basename(outTopoPath)} (${features.length} dissolved zones, ${kb} KB)`);
  return meta;
}

function buildIndianRiverLines(): GeoJSON.Feature[] {
  const nePath = "/tmp/datameet/ne_rivers.geojson";
  if (!fs.existsSync(nePath)) return [];
  const raw = JSON.parse(fs.readFileSync(nePath, "utf8")) as GeoJSON.FeatureCollection;
  const proj = geoAlbers()
    .center([0, 22])
    .rotate([-79, 0])
    .parallels([12, 32])
    .scale(1500)
    .translate([500, 420]);

  const clipAndProjectLine = (coords: number[][]): number[][] => {
    const pts: number[][] = [];
    for (const [lon, lat] of coords) {
      if (lon < 68.1 || lon > 97.4 || lat < 6.7 || lat > 37.1) continue;
      const p = proj([lon, lat]);
      if (p && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
        pts.push([Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
      }
    }
    return pts;
  };

  const out: GeoJSON.Feature[] = [];
  for (const feat of raw.features) {
    const name = String((feat.properties as Record<string, unknown>)?.name ?? "").trim();
    if (!INDIAN_RIVER_NAMES.has(name.toLowerCase())) continue;
    const g = feat.geometry;
    if (!g) continue;
    if (g.type === "LineString") {
      const pts = clipAndProjectLine(g.coordinates);
      if (pts.length >= 2) {
        out.push({ type: "Feature", properties: { name }, geometry: { type: "LineString", coordinates: pts } });
      }
    } else if (g.type === "MultiLineString") {
      const lines = g.coordinates.map(clipAndProjectLine).filter((l) => l.length >= 2);
      if (lines.length > 0) {
        out.push({ type: "Feature", properties: { name }, geometry: { type: "MultiLineString", coordinates: lines } });
      }
    }
  }
  console.log(`build-domain-geo: extracted ${out.length} Indian river LineStrings`);
  return out;
}

function main() {
  const geoDir = path.resolve(process.cwd(), "public/geo");
  const baseTopo = JSON.parse(fs.readFileSync(path.join(geoDir, "india-regions.topo.json"), "utf8")) as Topology;
  const regionsIdx = (JSON.parse(fs.readFileSync(path.join(geoDir, "regions-index.json"), "utf8")) as {
    regions: Record<string, { stateCode: string }>;
  }).regions;

  const riverLines = buildIndianRiverLines();

  const index: Record<string, Record<string, { name: string; stateName: string; categoryId: string; summary: string }>> = {
    rivers: buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/rivers/evergreen/data.json",
      path.join(geoDir, "india-basins.topo.json"),
      riverLines
    ),
    "soils-of-india": buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/earth-sciences/soils-of-india/data.json",
      path.join(geoDir, "india-soils.topo.json")
    ),
    "stones-and-rocks": buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/earth-sciences/stones-and-rocks/data.json",
      path.join(geoDir, "india-geology.topo.json")
    ),
    "vegetation-and-forests": buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/earth-sciences/vegetation-and-forests/data.json",
      path.join(geoDir, "india-biomes.topo.json")
    ),
    crops: buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/themes/crops/data.json",
      path.join(geoDir, "india-crops.topo.json")
    ),
    "mines-and-minerals": buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/earth-sciences/mines-and-minerals/data.json",
      path.join(geoDir, "india-minerals.topo.json")
    ),
    "industries-of-india": buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/themes/industries-of-india/data.json",
      path.join(geoDir, "india-industries.topo.json")
    ),
    "languages-2011": buildDissolvedDomainTopo(
      baseTopo,
      regionsIdx,
      "src/plugins/languages/2011/data.json",
      path.join(geoDir, "india-languages.topo.json")
    )
  };

  fs.writeFileSync(path.join(geoDir, "domain-geo-index.json"), JSON.stringify(index));
}

main();
