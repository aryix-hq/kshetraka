import fs from "node:fs";
import path from "node:path";
import { geoAlbers, geoArea, geoCentroid } from "d3-geo";
import * as topojson from "topojson-client";
import { topology } from "topojson-server";
import type { RegionIndexEntry, RegionsIndexFile } from "../src/types/plugin";
import { readJson, ROOT } from "./shared";

function projectRing(
  ring: number[][],
  proj: (pt: [number, number]) => [number, number] | null
): number[][] {
  const out: number[][] = [];
  for (const pt of ring) {
    const p = proj([pt[0], pt[1]]);
    if (p) out.push([Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
  }
  return out;
}

function projectFeature(
  feat: GeoJSON.Feature,
  proj: (pt: [number, number]) => [number, number] | null
): GeoJSON.Feature {
  const g = feat.geometry;
  if (g.type === "Polygon") {
    return {
      ...feat,
      geometry: {
        type: "Polygon",
        coordinates: g.coordinates.map((ring) => projectRing(ring, proj))
      }
    };
  }
  if (g.type === "MultiPolygon") {
    return {
      ...feat,
      geometry: {
        type: "MultiPolygon",
        coordinates: g.coordinates.map((poly) => poly.map((ring) => projectRing(ring, proj)))
      }
    };
  }
  return feat;
}

function main() {
  const inputPath = process.argv[2] || "/tmp/india_admin2.geojson";
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input GeoJSON not found at ${inputPath}`);
  }

  const raw = readJson<GeoJSON.FeatureCollection>(inputPath);
  const proj = geoAlbers()
    .center([0, 22])
    .rotate([-79, 0])
    .parallels([12, 32])
    .scale(1500)
    .translate([500, 420]);

  const projectedFeatures: GeoJSON.Feature[] = [];
  const regions: Record<string, RegionIndexEntry> = {};

  raw.features.forEach((feat, idx) => {
    const props = (feat.properties ?? {}) as Record<string, unknown>;
    const name = String(props.DISTRICT ?? props.ST_NM ?? props.name ?? `Region-${idx + 1}`);
    const stateName = String(props.ST_NM ?? name);
    const stNum = String(props.ST_CEN_CD ?? idx + 1).padStart(2, "0");
    const dtNum = String(props.censuscode ?? props.DT_CEN_CD ?? idx + 1).padStart(3, "0");
    const stateCode = `IN-${stNum}`;
    const regionId = `${stateCode}-${dtNum}`;

    const centroid = geoCentroid(feat) as [number, number];
    const steradians = geoArea(feat);
    const areaSqKm = Math.round(steradians * 6371 * 6371);

    regions[regionId] = {
      regionId,
      name,
      stateCode,
      stateName,
      centroid: [Math.round(centroid[0] * 1000) / 1000, Math.round(centroid[1] * 1000) / 1000],
      areaSqKm,
      aliases: []
    };

    const projFeat = projectFeature(feat, proj);
    projFeat.id = regionId;
    projFeat.properties = { regionId, name, stateName };
    projectedFeatures.push(projFeat);
  });

  const projectedFc: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: projectedFeatures
  };

  const topo = topology({ districts: projectedFc }, 3e3);
  const districtsObj = topo.objects.districts;
  const neighborsList =
    districtsObj.type === "GeometryCollection"
      ? topojson.neighbors(districtsObj.geometries as Parameters<typeof topojson.neighbors>[0])
      : [];

  const neighborsMap: Record<string, string[]> = {};
  if (districtsObj.type === "GeometryCollection") {
    districtsObj.geometries.forEach((geom, i) => {
      const id = String(geom.id ?? "");
      neighborsMap[id] = (neighborsList[i] ?? []).map((ni) =>
        String(districtsObj.geometries[ni]?.id ?? "")
      );
    });
  }

  const indexFile: RegionsIndexFile = {
    version: "datameet-states-1.0",
    baseMapLicense: {
      licenseCode: "CC-BY-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      attribution: "DataMeet Community Maps",
      shareAlikeRequired: false
    },
    regions,
    scopedAliases: []
  };

  const geoDir = path.join(ROOT, "public", "geo");
  fs.mkdirSync(geoDir, { recursive: true });
  fs.writeFileSync(path.join(geoDir, "india-regions.topo.json"), JSON.stringify(topo));
  fs.writeFileSync(path.join(geoDir, "regions-index.json"), JSON.stringify(indexFile));
  fs.writeFileSync(path.join(geoDir, "neighbors.json"), JSON.stringify(neighborsMap));

  console.log(
    `build:geo wrote ${projectedFeatures.length} regions -> public/geo/india-regions.topo.json (${(
      fs.statSync(path.join(geoDir, "india-regions.topo.json")).size / 1024
    ).toFixed(1)} KB)`
  );
}

main();
