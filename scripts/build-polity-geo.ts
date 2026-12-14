import fs from "node:fs";
import path from "node:path";
import * as topojson from "topojson-client";
import { topology } from "topojson-server";
import type { Topology } from "topojson-specification";

interface PolityEntity {
  polityId: string;
  name: string;
  category: string;
  sovereignPower: string;
  paletteToken: string;
}

interface TemporalSlice {
  polityId: string;
  sovereigntyStatus: string;
  rulingEntity: string;
}

interface PolityDataset {
  year: number;
  polities: Record<string, PolityEntity>;
  stateDefaults: Record<string, TemporalSlice[]>;
  records: Record<string, TemporalSlice[]>;
}

const HISTORIC_YEARS = [1947, 1950, 1953, 1954, 1956, 1960, 1962, 1963, 1966, 1971, 1972];

function main() {
  const geoDir = path.resolve(process.cwd(), "public/geo");
  const outDir = path.join(geoDir, "polities");
  fs.mkdirSync(outDir, { recursive: true });

  const baseTopo = JSON.parse(fs.readFileSync(path.join(geoDir, "india-regions.topo.json"), "utf8")) as Topology;
  const regionsIdx = (JSON.parse(fs.readFileSync(path.join(geoDir, "regions-index.json"), "utf8")) as {
    regions: Record<string, { stateCode: string }>;
  }).regions;

  const districtsObj = baseTopo.objects.districts;
  if (!districtsObj || districtsObj.type !== "GeometryCollection") {
    throw new Error("Invalid india-regions.topo.json");
  }

  const geoIndex: Record<
    string,
    Record<string, { name: string; stateName: string; polityId: string; category: string; paletteToken: string; sampleRegionId: string }>
  > = {};

  for (const yr of HISTORIC_YEARS) {
    const dataPath = path.resolve(process.cwd(), `src/plugins/polities/${yr}/data.json`);
    if (!fs.existsSync(dataPath)) continue;
    const data = JSON.parse(fs.readFileSync(dataPath, "utf8")) as PolityDataset;

    const byPolity: Record<string, { geoms: typeof districtsObj.geometries; sampleRid: string }> = {};
    for (const geom of districtsObj.geometries) {
      const rid = String(geom.id ?? (geom.properties as Record<string, unknown>)?.regionId ?? "");
      const sc = regionsIdx[rid]?.stateCode ?? rid.slice(0, 5);
      const normSc = sc === "IN-99" ? "IN-01" : sc;
      const slices = data.records?.[rid] ?? data.stateDefaults?.[sc] ?? data.stateDefaults?.[normSc];
      const top = slices?.[0];
      if (!top) continue;
      if (!byPolity[top.polityId]) {
        byPolity[top.polityId] = { geoms: [], sampleRid: rid };
      }
      byPolity[top.polityId].geoms.push(geom);
    }

    const features: GeoJSON.Feature[] = [];
    const pluginId = `polities-${yr}`;
    geoIndex[pluginId] = {};

    for (const [polityId, bucket] of Object.entries(byPolity)) {
      const p = data.polities[polityId];
      if (!p) continue;
      const merged = topojson.merge(baseTopo, bucket.geoms as Parameters<typeof topojson.merge>[1]);
      const zoneId = `POLITY-${polityId}`;
      features.push({
        type: "Feature",
        id: zoneId,
        properties: { regionId: zoneId, name: p.name, stateName: p.category, polityId },
        geometry: merged
      });
      geoIndex[pluginId][zoneId] = {
        name: p.name,
        stateName: `${p.category} · ${yr}`,
        polityId,
        category: p.category,
        paletteToken: p.paletteToken,
        sampleRegionId: bucket.sampleRid
      };
    }

    const outTopo = topology(
      { constituencies: { type: "FeatureCollection", features } as unknown as GeoJSON.GeoJsonObject },
      3e3
    );
    const outPath = path.join(outDir, `${pluginId}.topo.json`);
    fs.writeFileSync(outPath, JSON.stringify(outTopo));
    console.log(
      `build-polity-geo: ${pluginId}.topo.json (${features.length} polities, ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`
    );
  }

  fs.writeFileSync(path.join(geoDir, "polities-geo-index.json"), JSON.stringify(geoIndex));
  console.log("build-polity-geo: wrote public/geo/polities-geo-index.json");
}

main();
