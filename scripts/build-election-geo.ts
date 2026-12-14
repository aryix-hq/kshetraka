import fs from "node:fs";
import path from "node:path";
import { geoAlbers, geoCentroid } from "d3-geo";
import { topology } from "topojson-server";

function projectRing(ring: number[][], proj: (pt: [number, number]) => [number, number] | null): number[][] {
  const out: number[][] = [];
  for (const pt of ring) {
    const p = proj([pt[0], pt[1]]);
    if (p && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
      out.push([Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
    }
  }
  return out;
}

function projectFeature(
  feat: GeoJSON.Feature,
  proj: (pt: [number, number]) => [number, number] | null
): GeoJSON.Feature | null {
  const g = feat.geometry;
  if (!g) return null;
  if (g.type === "Polygon") {
    const coords = g.coordinates.map((ring) => projectRing(ring, proj)).filter((r) => r.length >= 3);
    if (coords.length === 0) return null;
    return { ...feat, geometry: { type: "Polygon", coordinates: coords } };
  }
  if (g.type === "MultiPolygon") {
    const coords = g.coordinates
      .map((poly) => poly.map((ring) => projectRing(ring, proj)).filter((r) => r.length >= 3))
      .filter((p) => p.length > 0);
    if (coords.length === 0) return null;
    return { ...feat, geometry: { type: "MultiPolygon", coordinates: coords } };
  }
  return null;
}

function main() {
  const pcPath = process.argv[2] || "/tmp/datameet/india_pc_2019.geojson";
  const acPath = process.argv[3] || "/tmp/datameet/india_ac.geojson";
  const geoDir = path.resolve(process.cwd(), "public/geo");
  const acDir = path.join(geoDir, "ac");
  fs.mkdirSync(acDir, { recursive: true });

  const proj = geoAlbers()
    .center([0, 22])
    .rotate([-79, 0])
    .parallels([12, 32])
    .scale(1500)
    .translate([500, 420]);

  // 1. Parliamentary Constituencies (543 PCs)
  const rawPc = JSON.parse(fs.readFileSync(pcPath, "utf8")) as GeoJSON.FeatureCollection;
  const pcFeatures: GeoJSON.Feature[] = [];
  const pcIndex: Record<string, { regionId: string; name: string; stateCode: string; stateName: string; pcNo: number; category: string; centroid: [number, number] }> = {};

  rawPc.features.forEach((feat, idx) => {
    const props = (feat.properties ?? {}) as Record<string, unknown>;
    const stNum = String(props.st_code ?? props.ST_CODE ?? idx + 1).padStart(2, "0");
    const pcNo = Number(props.pc_no ?? props.PC_NO ?? idx + 1);
    const stateCode = `IN-${stNum}`;
    const regionId = `PC-${stNum}-${String(pcNo).padStart(2, "0")}`;
    const name = String(props.pc_name ?? props.PC_NAME ?? regionId).trim();
    const stateName = String(props.st_name ?? props.ST_NAME ?? stateCode).trim();
    const category = String(props.pc_category ?? "GEN").trim();
    const c = geoCentroid(feat) as [number, number];
    const projected = projectFeature(feat, proj);
    if (!projected) return;
    projected.id = regionId;
    projected.properties = { regionId, name, stateCode, stateName, pcNo, category };
    pcFeatures.push(projected);
    pcIndex[regionId] = {
      regionId,
      name,
      stateCode,
      stateName,
      pcNo,
      category,
      centroid: [Math.round(c[0] * 1000) / 1000, Math.round(c[1] * 1000) / 1000]
    };
  });

  const pcFc: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: pcFeatures };
  const pcTopo = topology({ constituencies: pcFc as unknown as GeoJSON.GeoJsonObject }, 3e3);
  const pcOut = path.join(geoDir, "india-pc-2008.topo.json");
  fs.writeFileSync(pcOut, JSON.stringify(pcTopo));
  fs.writeFileSync(path.join(geoDir, "pc-index.json"), JSON.stringify({ regions: pcIndex }));
  console.log(
    `build-election-geo: wrote ${pcFeatures.length} PCs -> public/geo/india-pc-2008.topo.json (${(
      fs.statSync(pcOut).size / 1024
    ).toFixed(1)} KB)`
  );

  // 2. Assembly Constituencies (partitioned by stateCode)
  const rawAc = JSON.parse(fs.readFileSync(acPath, "utf8")) as GeoJSON.FeatureCollection;
  const acByState: Record<string, GeoJSON.Feature[]> = {};
  const acIndex: Record<string, { regionId: string; name: string; stateCode: string; stateName: string; acNo: number; pcName: string }> = {};

  rawAc.features.forEach((feat, idx) => {
    const props = (feat.properties ?? {}) as Record<string, unknown>;
    const stNum = String(props.ST_CODE ?? props.st_code ?? 0).padStart(2, "0");
    if (stNum === "00") return;
    const acNo = Number(props.AC_NO ?? props.ac_no ?? idx + 1);
    if (!acNo || acNo <= 0) return;
    const stateCode = `IN-${stNum}`;
    const regionId = `AC-${stNum}-${String(acNo).padStart(3, "0")}`;
    const name = String(props.AC_NAME ?? props.ac_name ?? regionId).trim();
    const stateName = String(props.ST_NAME ?? props.st_name ?? stateCode).trim();
    const pcName = String(props.PC_NAME ?? props.pc_name ?? "").trim();
    const projected = projectFeature(feat, proj);
    if (!projected) return;
    projected.id = regionId;
    projected.properties = { regionId, name, stateCode, stateName, acNo, pcName };
    if (!acByState[stateCode]) acByState[stateCode] = [];
    acByState[stateCode].push(projected);
    acIndex[regionId] = { regionId, name, stateCode, stateName, acNo, pcName };
  });

  let maxAcSize = 0;
  for (const [stateCode, features] of Object.entries(acByState)) {
    const acFc: GeoJSON.FeatureCollection = { type: "FeatureCollection", features };
    const acTopo = topology({ constituencies: acFc as unknown as GeoJSON.GeoJsonObject }, 3e3);
    const outPath = path.join(acDir, `${stateCode}.topo.json`);
    fs.writeFileSync(outPath, JSON.stringify(acTopo));
    const sz = fs.statSync(outPath).size;
    if (sz > maxAcSize) maxAcSize = sz;
  }
  fs.writeFileSync(path.join(geoDir, "ac-index.json"), JSON.stringify({ regions: acIndex }));
  console.log(
    `build-election-geo: wrote ${Object.keys(acByState).length} state AC TopoJSONs (${Object.keys(acIndex).length} ACs, max ${(
      maxAcSize / 1024
    ).toFixed(1)} KB)`
  );
}

main();
