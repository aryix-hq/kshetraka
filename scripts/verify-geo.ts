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

function validateHeroSvgs(): number {
  const heroDir = path.join(ROOT, "public", "hero");
  if (!fs.existsSync(heroDir)) return 0;
  const svgFiles = fs.readdirSync(heroDir).filter((f) => f.endsWith(".svg"));
  for (const file of svgFiles) {
    const fullPath = path.join(heroDir, file);
    const size = fs.statSync(fullPath).size;
    if (size > 100 * 1024) {
      throw new Error(`Hero SVG budget exceeded (${file}: ${size} bytes > 102400)`);
    }
    const svg = fs.readFileSync(fullPath, "utf-8");
    const dMatches = Array.from(svg.matchAll(/d="([^"]+)"/g));
    if (dMatches.length === 0) {
      throw new Error(`Hero SVG has no paths: ${file}`);
    }
    let maxJump = 0;
    for (const m of dMatches) {
      const subpaths = m[1].split("M").slice(1);
      for (const sp of subpaths) {
        const isClosed = sp.includes("Z");
        const clean = sp.replace(/Z/g, "");
        const tokens = clean.match(/[Ll]?-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?/g) ?? [];
        const coords: Array<[number, number]> = [];
        let curX = 0;
        let curY = 0;
        for (let idx = 0; idx < tokens.length; idx++) {
          const tok = tokens[idx];
          const isRel = tok.startsWith("l");
          const numStr = tok.replace(/^[Ll]/, "");
          const [x, y] = numStr.split(",").map(Number);
          if (!Number.isFinite(x) || !Number.isFinite(y)) {
            throw new Error(`Non-finite vertex in hero SVG ${file}`);
          }
          if (idx === 0) {
            curX = x;
            curY = y;
          } else if (isRel) {
            curX += x;
            curY += y;
          } else {
            curX = x;
            curY = y;
          }
          coords.push([curX, curY]);
        }
        for (let i = 1; i < coords.length; i++) {
          const d = Math.hypot(coords[i][0] - coords[i - 1][0], coords[i][1] - coords[i - 1][1]);
          if (d > maxJump) maxJump = d;
        }
        if (isClosed && coords.length >= 2) {
          const d = Math.hypot(
            coords[0][0] - coords[coords.length - 1][0],
            coords[0][1] - coords[coords.length - 1][1]
          );
          if (d > maxJump) maxJump = d;
        }
      }
    }
    if (maxJump > 50) {
      throw new Error(
        `Broken polygon / spike detected in hero SVG ${file}: maxJump=${maxJump.toFixed(1)}px > 50px`
      );
    }
  }
  return svgFiles.length;
}

function validateDistrictCrosswalk(): number {
  const cwPath = path.join(ROOT, "public", "data", "district-crosswalk.json");
  const idxPath = path.join(ROOT, "public", "geo", "regions-index.json");
  if (!fs.existsSync(cwPath) || !fs.existsSync(idxPath)) return 0;
  const cw = JSON.parse(fs.readFileSync(cwPath, "utf-8")) as {
    districtCrosswalk: Array<{ modernName: string; parentRegionId: string; parentName2011: string; change: string; year: number }>;
  };
  const idx = JSON.parse(fs.readFileSync(idxPath, "utf-8")) as {
    regions: Record<string, { name: string; stateName: string }>;
  };
  for (const entry of cw.districtCrosswalk) {
    const reg = idx.regions[entry.parentRegionId];
    if (!reg) {
      throw new Error(
        `Crosswalk entry "${entry.modernName}" references unknown parentRegionId "${entry.parentRegionId}"`
      );
    }
  }
  return cw.districtCrosswalk.length;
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
  const heroCount = validateHeroSvgs();
  const crosswalkCount = validateDistrictCrosswalk();
  console.log(
    `verify:geo passed (${files.length} TopoJSON files + ${heroCount} hero SVGs + ${crosswalkCount} crosswalk aliases checked, 0 unclosed/spikes)`
  );
}

main();
