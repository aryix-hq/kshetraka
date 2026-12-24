import fs from "node:fs";
import path from "node:path";
import * as topojson from "topojson-client";
import type { Topology } from "topojson-specification";
import { ROOT } from "./shared";

const MAX_BYTES = 1_500_000;

function validateTopologyGeometry(filePath: string): {
  features: number;
  unclosed: number;
  tinyRings: number;
  maxJump: number;
} {
  const topo = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Topology;
  let features = 0;
  let unclosed = 0;
  let tinyRings = 0;
  let maxJump = 0;

  for (const obj of Object.values(topo.objects ?? {})) {
    const fc = topojson.feature(topo, obj) as unknown as GeoJSON.FeatureCollection | GeoJSON.Feature;
    const list = fc.type === "FeatureCollection" ? fc.features : [fc];
    features += list.length;
    for (const f of list) {
      if (!f.geometry) continue;
      const polys =
        f.geometry.type === "Polygon"
          ? [f.geometry.coordinates]
          : f.geometry.type === "MultiPolygon"
            ? f.geometry.coordinates
            : [];
      for (const poly of polys) {
        for (const ring of poly) {
          if (ring.length < 4) {
            tinyRings++;
            continue;
          }
          const a = ring[0];
          const b = ring[ring.length - 1];
          if (Math.abs(a[0] - b[0]) > 1e-3 || Math.abs(a[1] - b[1]) > 1e-3) {
            unclosed++;
          }
          for (let i = 1; i < ring.length; i++) {
            const d = Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]);
            if (d > maxJump) maxJump = d;
          }
        }
      }
    }
  }
  return { features, unclosed, tinyRings, maxJump };
}

function main() {
  const geoDir = path.join(ROOT, "public", "geo");
  if (!fs.existsSync(geoDir)) {
    throw new Error("Missing public/geo directory");
  }
  const files = fs
    .readdirSync(geoDir)
    .filter((f) => f.endsWith(".json") && f.includes("topo"));

  for (const file of files) {
    const fullPath = path.join(geoDir, file);
    const size = fs.statSync(fullPath).size;
    if (size > MAX_BYTES) {
      throw new Error(`TopoJSON budget exceeded (${file}: ${size} bytes > ${MAX_BYTES})`);
    }
    const stats = validateTopologyGeometry(fullPath);
    if (stats.unclosed > 0 || stats.tinyRings > 0) {
      throw new Error(
        `Invalid geometry in ${file}: unclosed=${stats.unclosed}, tinyRings=${stats.tinyRings}, maxJump=${stats.maxJump.toFixed(1)}`
      );
    }
    const maxAllowedJump = file.includes("subcontinent") ? 80 : 40;
    if (stats.maxJump > maxAllowedJump) {
      throw new Error(
        `Spike/jump detected in ${file}: maxJump=${stats.maxJump.toFixed(1)} > ${maxAllowedJump}`
      );
    }
  }
  console.log(`verify:geo passed (${files.length} TopoJSON files geometry-checked, 0 unclosed/spikes)`);
}

main();
