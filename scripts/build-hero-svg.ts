import fs from "node:fs";
import path from "node:path";
import { feature, mesh } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Position } from "geojson";
import { resolvePaletteHex } from "../src/core/palettes";

const ERA_YEARS = ["300", "1526", "1947", "2026"] as const;
const MAX_SVG_BYTES = 100 * 1024;
const SIMPLIFY_MIN_DIST_SQ = 3.8 * 3.8;

interface DistrictProps {
  regionId?: string;
  name?: string;
  stateName?: string;
}

interface PolityMeta {
  polityId: string;
  name: string;
  paletteToken: string;
}

interface PolityAssignment {
  polityId: string;
  areaShareBps?: number;
}

interface PolityDataset {
  year: number;
  eraLabel?: string;
  polities: Record<string, PolityMeta>;
  stateDefaults: Record<string, PolityAssignment[]>;
  records: Record<string, PolityAssignment[]>;
}

function simplifyRing(ring: Position[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const pt of ring) {
    const x = Math.round(pt[0]);
    const y = Math.round(pt[1]);
    if (out.length === 0) {
      out.push([x, y]);
      continue;
    }
    const prev = out[out.length - 1];
    const dx = x - prev[0];
    const dy = y - prev[1];
    if (dx * dx + dy * dy >= SIMPLIFY_MIN_DIST_SQ) {
      out.push([x, y]);
    }
  }
  if (out.length < 3) return [];
  const first = out[0];
  const last = out[out.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) {
    out.pop();
  }
  return out.length >= 3 ? out : [];
}

function geometryToPaths(geom: GeoJSON.Geometry): string[] {
  const parts: string[] = [];
  const polys =
    geom.type === "Polygon"
      ? [geom.coordinates]
      : geom.type === "MultiPolygon"
        ? geom.coordinates
        : [];
  for (const poly of polys) {
    for (const ring of poly) {
      const pts = simplifyRing(ring);
      if (pts.length < 3) continue;
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        d += `l${pts[i][0] - pts[i - 1][0]},${pts[i][1] - pts[i - 1][1]}`;
      }
      parts.push(`${d}Z`);
    }
  }
  return parts;
}

function multiLineToPath(coords: Position[][]): string {
  const parts: string[] = [];
  for (const line of coords) {
    const pts: Array<[number, number]> = [];
    for (const pt of line) {
      const x = Math.round(pt[0]);
      const y = Math.round(pt[1]);
      if (pts.length === 0) {
        pts.push([x, y]);
        continue;
      }
      const prev = pts[pts.length - 1];
      const dx = x - prev[0];
      const dy = y - prev[1];
      if (dx * dx + dy * dy >= SIMPLIFY_MIN_DIST_SQ) {
        pts.push([x, y]);
      }
    }
    if (pts.length < 2) continue;
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      d += `L${pts[i][0]},${pts[i][1]}`;
    }
    parts.push(d);
  }
  return parts.join("");
}

function resolvePrimaryPolityId(dataset: PolityDataset, regionId: string): string | null {
  const stateCode = regionId.slice(0, 5);
  const assignments = dataset.records[regionId] ?? dataset.stateDefaults[stateCode];
  if (!assignments || assignments.length === 0) return null;
  let best = assignments[0];
  for (const a of assignments) {
    if ((a.areaShareBps ?? 0) > (best.areaShareBps ?? 0)) {
      best = a;
    }
  }
  return best.polityId;
}

function main() {
  const root = process.cwd();
  const topoPath = path.join(root, "public/geo/india-regions.topo.json");
  const outDir = path.join(root, "public/hero");
  fs.mkdirSync(outDir, { recursive: true });

  const topo = JSON.parse(fs.readFileSync(topoPath, "utf8")) as Topology<{
    districts: GeometryCollection<DistrictProps>;
  }>;

  const bbox = topo.bbox ?? [244.7, 22.56, 920.31, 801.79];
  const pad = 16;
  const vx = Math.floor(bbox[0] - pad);
  const vy = Math.floor(bbox[1] - pad);
  const vw = Math.ceil(bbox[2] - bbox[0] + pad * 2);
  const vh = Math.ceil(bbox[3] - bbox[1] + pad * 2);

  // Extract individual district polygons directly (never use topojson.merge(), which can
  // introduce diagonal stitching spikes / black triangles under evenodd winding).
  const fc = feature(topo, topo.objects.districts) as unknown as GeoJSON.FeatureCollection;
  const districtPaths = new Map<string, string[]>();
  for (const feat of fc.features) {
    if (!feat.geometry) continue;
    const props = (feat.properties ?? {}) as DistrictProps;
    const regionId = props.regionId ?? String(feat.id ?? "");
    if (!regionId) continue;
    const paths = geometryToPaths(feat.geometry);
    if (paths.length > 0) {
      districtPaths.set(regionId, paths);
    }
  }

  // Outer national silhouette computed once
  const outerMesh = mesh(topo, topo.objects.districts, (a, b) => a === b);
  const outerPath = multiLineToPath(outerMesh.coordinates);

  for (const year of ERA_YEARS) {
    const dataPath = path.join(root, `src/plugins/polities/${year}/data.json`);
    const dataset = JSON.parse(fs.readFileSync(dataPath, "utf8")) as PolityDataset;

    const groups = new Map<string, string[]>();
    for (const [regionId, paths] of districtPaths.entries()) {
      const polityId = resolvePrimaryPolityId(dataset, regionId);
      if (!polityId) continue;
      const list = groups.get(polityId) ?? [];
      list.push(...paths);
      groups.set(polityId, list);
    }

    const pathEls: string[] = [];
    for (const [polityId, dList] of groups.entries()) {
      if (dList.length === 0) continue;
      const meta = dataset.polities[polityId];
      const fill = resolvePaletteHex(meta?.paletteToken ?? "deccan-slate", "dark");
      const safeTitle = (meta?.name ?? polityId)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
      // Matching fill stroke hides subpixel anti-aliasing seams between adjacent districts
      // while avoiding any merged-ring winding artifacts.
      pathEls.push(
        `<path d="${dList.join("")}" fill="${fill}" stroke="${fill}" stroke-width="0.65" stroke-linejoin="round"><title>${safeTitle}</title></path>`
      );
    }

    if (pathEls.length === 0) {
      throw new Error(`No polity paths generated for year ${year}`);
    }

    const labelYear = year === "300" ? "300 CE" : year;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="India polities map preview for ${labelYear}">
<g>${pathEls.join("")}</g>
<path d="${outerPath}" fill="none" stroke="rgba(245,238,220,0.45)" stroke-width="1.2" stroke-linejoin="round"/>
</svg>\n`;

    const outPath = path.join(outDir, `polities-${year}.svg`);
    fs.writeFileSync(outPath, svg, "utf8");
    const size = Buffer.byteLength(svg, "utf8");
    if (size > MAX_SVG_BYTES) {
      throw new Error(`Hero SVG for ${year} exceeds 100 KB limit: ${size} bytes`);
    }
    console.log(
      `Generated ${path.relative(root, outPath)}: ${pathEls.length} polities, ${(size / 1024).toFixed(1)} KB`
    );
  }
}

main();
