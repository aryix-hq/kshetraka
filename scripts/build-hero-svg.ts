import fs from "node:fs";
import path from "node:path";
import { merge, mesh } from "topojson-client";
import type {
  Topology,
  GeometryCollection,
  Polygon as TopoPolygon,
  MultiPolygon as TopoMultiPolygon
} from "topojson-specification";
import type { MultiPolygon, Position } from "geojson";
import { resolvePaletteHex } from "../src/core/palettes";

const ERA_YEARS = ["300", "1526", "1947", "2026"] as const;
const MAX_SVG_BYTES = 100 * 1024;
const SIMPLIFY_MIN_DIST_SQ = 1.6 * 1.6; // ~1.6px in ~709x812 viewBox (sub-pixel when rendered at ~340px)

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

function multiPolygonToPath(geom: MultiPolygon): string {
  const parts: string[] = [];
  for (const poly of geom.coordinates) {
    for (const ring of poly) {
      const pts = simplifyRing(ring);
      if (pts.length < 3) continue;
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        d += `L${pts[i][0]},${pts[i][1]}`;
      }
      parts.push(`${d}Z`);
    }
  }
  return parts.join("");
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

  // Outer national silhouette computed once
  const outerMesh = mesh(topo, topo.objects.districts, (a, b) => a === b);
  const outerPath = multiLineToPath(outerMesh.coordinates);

  for (const year of ERA_YEARS) {
    const dataPath = path.join(root, `src/plugins/polities/${year}/data.json`);
    const dataset = JSON.parse(fs.readFileSync(dataPath, "utf8")) as PolityDataset;

    const groups = new Map<string, Array<TopoPolygon<DistrictProps> | TopoMultiPolygon<DistrictProps>>>();
    for (const geom of topo.objects.districts.geometries) {
      if (geom.type !== "Polygon" && geom.type !== "MultiPolygon") continue;
      const props = (geom.properties ?? {}) as DistrictProps;
      const regionId = props.regionId ?? String(geom.id ?? "");
      const polityId = resolvePrimaryPolityId(dataset, regionId);
      if (!polityId) continue;
      const list = groups.get(polityId) ?? [];
      list.push(geom);
      groups.set(polityId, list);
    }

    const pathEls: string[] = [];
    for (const [polityId, geoms] of groups.entries()) {
      const merged = merge(topo, geoms);
      const d = multiPolygonToPath(merged);
      if (!d) continue;
      const meta = dataset.polities[polityId];
      const fill = resolvePaletteHex(meta?.paletteToken ?? "deccan-slate", "dark");
      const safeTitle = (meta?.name ?? polityId).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      pathEls.push(`<path d="${d}" fill="${fill}" fill-rule="evenodd" stroke="#181613" stroke-width="0.9" stroke-linejoin="round"><title>${safeTitle}</title></path>`);
    }

    if (pathEls.length === 0) {
      throw new Error(`No polity paths generated for year ${year}`);
    }

    const labelYear = year === "300" ? "300 CE" : year;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="India polities map preview for ${labelYear}">
<g>${pathEls.join("")}</g>
<path d="${outerPath}" fill="none" stroke="rgba(245,238,220,0.42)" stroke-width="1.2" stroke-linejoin="round"/>
</svg>\n`;

    const outPath = path.join(outDir, `polities-${year}.svg`);
    fs.writeFileSync(outPath, svg, "utf8");
    const size = Buffer.byteLength(svg, "utf8");
    if (size > MAX_SVG_BYTES) {
      throw new Error(`Hero SVG for ${year} exceeds 100 KB limit: ${size} bytes`);
    }
    console.log(`Generated ${path.relative(root, outPath)}: ${pathEls.length} polities, ${(size / 1024).toFixed(1)} KB`);
  }
}

main();
