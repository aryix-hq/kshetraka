import { useEffect, useRef, useState } from "react";
import { geoPath } from "d3-geo";
import * as topojson from "topojson-client";
import type { Topology } from "topojson-specification";
import type { ThemeMode } from "./palettes";
import { resolveRegionPaint, type LoadedDataset } from "../plugins/loader";
import type { RegionsIndexFile } from "../types/plugin";

interface CompiledRegion {
  regionId: string;
  stateCode?: string;
  path2d: Path2D;
  svgPath: string;
  bbox: [number, number, number, number];
  rings: number[][][];
  centroidPx: [number, number];
  isPointHint: boolean;
}

interface MapCanvasProps {
  topology: Topology | null;
  regionsIndex: RegionsIndexFile | null;
  dataset: LoadedDataset | null;
  theme: ThemeMode;
  selectedRegionId: string | null;
  flyToRegionId?: string | null;
  stateScopeCode?: string | null;
  activeFilterIds: Set<string>;
  showStateBorders?: boolean;
  showDistrictBorders?: boolean;
  hasOpenDrawer?: boolean;
  electionTopology?: Topology | null;
  electionFills?: Record<string, string> | null;
  electionMeta?: Record<string, { name: string; stateName: string; stateCode?: string }> | null;
  subcontinentTopology?: Topology | null;
  extFills?: Record<string, { color: string; label?: string }> | null;
  extSites?: Array<{ id: string; label: string; extId: string; x: number; y: number; domain: string }> | null;
  compareDiffIds?: Set<string> | null;
  onSelectRegion: (regionId: string | null) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

function pointInRing(x: number, y: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function createHatchPattern(ctx: CanvasRenderingContext2D, color: string): CanvasPattern | null {
  const tile = document.createElement("canvas");
  tile.width = 16;
  tile.height = 16;
  const tctx = tile.getContext("2d");
  if (!tctx) return null;
  tctx.strokeStyle = color;
  tctx.lineWidth = 2;
  tctx.beginPath();
  tctx.moveTo(0, 16);
  tctx.lineTo(16, 0);
  tctx.moveTo(-4, 4);
  tctx.lineTo(4, -4);
  tctx.moveTo(12, 20);
  tctx.lineTo(20, 12);
  tctx.stroke();
  return ctx.createPattern(tile, "repeat");
}

export function MapCanvas({
  topology,
  regionsIndex,
  dataset,
  theme,
  selectedRegionId,
  flyToRegionId,
  stateScopeCode,
  activeFilterIds,
  showStateBorders = true,
  showDistrictBorders = true,
  hasOpenDrawer = false,
  electionTopology = null,
  electionFills = null,
  electionMeta = null,
  subcontinentTopology = null,
  extFills = null,
  extSites = null,
  compareDiffIds = null,
  onSelectRegion,
  onCanvasReady
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgGroupRef = useRef<SVGGElement>(null);
  const compiledRef = useRef<CompiledRegion[]>([]);
  const gridRef = useRef<Map<number, CompiledRegion[]>>(new Map());
  const externalPath2DRef = useRef<Path2D | null>(null);
  const statePath2DRef = useRef<Path2D | null>(null);
  const districtPath2DRef = useRef<Path2D | null>(null);
  const subcontinentPathsRef = useRef<Array<{ id: string; name: string; path2d: Path2D; cx: number; cy: number }>>([]);
  const riverLinesRef = useRef<Array<{ name: string; path2d: Path2D }>>([]);
  const cameraRef = useRef({ k: 1, tx: 0, ty: 0 });
  const flyAnimRef = useRef<number | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    moved: false
  });
  const rafRef = useRef<number | null>(null);
  const drawCanvasRef = useRef<() => void>(() => {});
  const hatchCacheRef = useRef<{ key: string; pattern: CanvasPattern | null } | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const fitCamera = () => {
    const el = containerRef.current;
    if (!el || compiledRef.current.length === 0) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const r of compiledRef.current) {
      if (r.bbox[0] < minX) minX = r.bbox[0];
      if (r.bbox[1] < minY) minY = r.bbox[1];
      if (r.bbox[2] > maxX) maxX = r.bbox[2];
      if (r.bbox[3] > maxY) maxY = r.bbox[3];
    }
    const w = el.clientWidth || 1000;
    const h = el.clientHeight || 800;
    const dx = Math.max(1, maxX - minX);
    const dy = Math.max(1, maxY - minY);
    const k = Math.min((w * 0.78) / dx, (h * 0.78) / dy);
    const tx = (w - dx * k) / 2 - minX * k;
    const ty = (h - dy * k) / 2 - minY * k;
    cameraRef.current = { k, tx, ty };
  };

  useEffect(() => {
    const activeTopo = electionTopology ?? topology;
    if (!activeTopo) return;
    const targetObj = electionTopology
      ? activeTopo.objects.constituencies
      : activeTopo.objects.districts;
    if (!targetObj) return;

    const fc = topojson.feature(activeTopo, targetObj) as unknown as GeoJSON.FeatureCollection;
    const strGen = geoPath();
    const compiled: CompiledRegion[] = [];

    for (const feat of fc.features) {
      const props = (feat.properties ?? {}) as Record<string, unknown>;
      const regionId = String(props.regionId ?? feat.id ?? "");
      if (!regionId) continue;
      const svgPath = strGen(feat) ?? "";
      const p2d = new Path2D(svgPath);
      const bounds = strGen.bounds(feat);
      const centroid = strGen.centroid(feat);

      const rings: number[][][] = [];
      if (feat.geometry?.type === "Polygon") {
        rings.push(...feat.geometry.coordinates);
      } else if (feat.geometry?.type === "MultiPolygon") {
        for (const poly of feat.geometry.coordinates) {
          rings.push(...poly);
        }
      }

      const meta = regionsIndex?.regions[regionId];
      const eMeta = electionMeta?.[regionId];
      compiled.push({
        regionId,
        stateCode: meta?.stateCode ?? eMeta?.stateCode ?? (props.stateCode ? String(props.stateCode) : undefined),
        path2d: p2d,
        svgPath,
        bbox: [bounds[0][0], bounds[0][1], bounds[1][0], bounds[1][1]],
        rings,
        centroidPx: [centroid[0] || 0, centroid[1] || 0],
        isPointHint: meta?.displayHint === "point-marker-below-zoom"
      });
    }

    compiledRef.current = compiled;
    // Build 32x32 spatial grid for O(1) hit-testing
    const grid = new Map<number, CompiledRegion[]>();
    const cellSize = 32;
    for (const r of compiled) {
      const x0 = Math.floor(r.bbox[0] / cellSize);
      const x1 = Math.floor(r.bbox[2] / cellSize);
      const y0 = Math.floor(r.bbox[1] / cellSize);
      const y1 = Math.floor(r.bbox[3] / cellSize);
      for (let gx = x0; gx <= x1; gx++) {
        for (let gy = y0; gy <= y1; gy++) {
          const key = (gx + 50) * 1000 + (gy + 50);
          let bucket = grid.get(key);
          if (!bucket) {
            bucket = [];
            grid.set(key, bucket);
          }
          bucket.push(r);
        }
      }
    }
    gridRef.current = grid;
    const TELANGANA_IDS = new Set([
      "IN-28-532", "IN-28-533", "IN-28-534", "IN-28-535", "IN-28-536",
      "IN-28-537", "IN-28-538", "IN-28-539", "IN-28-540", "IN-28-541"
    ]);
    const LADAKH_IDS = new Set(["IN-01-003", "IN-01-004"]);

    const normState = (
      feat: { id?: string | number; properties?: Record<string, unknown> } | undefined
    ) => {
      const rid = String(feat?.id ?? feat?.properties?.regionId ?? "");
      if (TELANGANA_IDS.has(rid)) return "IN-TG";
      if (LADAKH_IDS.has(rid)) return "IN-LA";
      const sc =
        (feat?.properties?.stateCode ? String(feat.properties.stateCode) : undefined) ??
        regionsIndex?.regions[rid]?.stateCode ??
        rid.slice(0, 5);
      return sc === "IN-99" ? "IN-01" : sc;
    };

    if (!electionTopology && topology?.objects.externalBoundary) {
      const ext = topojson.feature(topology, topology.objects.externalBoundary);
      const extSvg = strGen(ext as unknown as GeoJSON.FeatureCollection) ?? "";
      externalPath2DRef.current = extSvg ? new Path2D(extSvg) : null;
    } else {
      const extMesh = topojson.mesh(
        activeTopo,
        targetObj as unknown as Parameters<typeof topojson.mesh>[1],
        (a, b) => a === b
      );
      const extSvg = strGen(extMesh) ?? "";
      externalPath2DRef.current = extSvg ? new Path2D(extSvg) : null;
    }

    const stateMesh = topojson.mesh(
      activeTopo,
      targetObj as unknown as Parameters<typeof topojson.mesh>[1],
      (a, b) => a !== b && normState(a) !== normState(b)
    );
    const stateSvg = strGen(stateMesh) ?? "";
    statePath2DRef.current = stateSvg ? new Path2D(stateSvg) : null;

    const districtMesh = topojson.mesh(
      activeTopo,
      targetObj as unknown as Parameters<typeof topojson.mesh>[1],
      (a, b) => a !== b && normState(a) === normState(b)
    );
    const districtSvg = strGen(districtMesh) ?? "";
    districtPath2DRef.current = districtSvg ? new Path2D(districtSvg) : null;

    if (activeTopo.objects.rivers) {
      const rfc = topojson.feature(activeTopo, activeTopo.objects.rivers) as unknown as GeoJSON.FeatureCollection;
      const lines: Array<{ name: string; path2d: Path2D }> = [];
      for (const rf of rfc.features) {
        const dStr = strGen(rf) ?? "";
        if (dStr) {
          lines.push({
            name: String((rf.properties as Record<string, unknown>)?.name ?? ""),
            path2d: new Path2D(dStr)
          });
        }
      }
      riverLinesRef.current = lines;
    } else {
      riverLinesRef.current = [];
    }

    fitCamera();
    scheduleDraw();
  }, [topology, electionTopology, regionsIndex, electionMeta]);

  const scheduleDraw = () => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      drawCanvas();
    });
  };

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const el = containerRef.current;
    if (!canvas || !el) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const styles = getComputedStyle(document.documentElement);
    const oceanBg = styles.getPropertyValue("--bg-canvas").trim() || "#12110F";
    const unmappedFill = styles.getPropertyValue("--map-nodata-fill").trim() || "#1F1D19";
    const strokeCol = styles.getPropertyValue("--map-district-stroke").trim() || "#4A4339";
    const extStroke = styles.getPropertyValue("--map-external-boundary").trim() || "#D8D0C0";
    const disputedStripe = "rgba(243, 239, 230, 0.36)";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = oceanBg;
    ctx.fillRect(0, 0, w, h);

    const { k, tx, ty } = cameraRef.current;
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
    ctx.lineWidth = 0.75 / k;
    ctx.strokeStyle = strokeCol;

    const hatchKey = `${theme}:${disputedStripe}`;
    if (!hatchCacheRef.current || hatchCacheRef.current.key !== hatchKey) {
      hatchCacheRef.current = {
        key: hatchKey,
        pattern: createHatchPattern(ctx, disputedStripe)
      };
    }
    const hatchPattern = hatchCacheRef.current.pattern;

    // Render subtle archival neighboring territories (EXT-*) behind India when active
    if (subcontinentTopology?.objects.neighbors) {
      if (subcontinentPathsRef.current.length === 0) {
        const sfc = topojson.feature(
          subcontinentTopology,
          subcontinentTopology.objects.neighbors
        ) as unknown as GeoJSON.FeatureCollection;
        const sgen = geoPath();
        subcontinentPathsRef.current = sfc.features.map((f) => {
          const dStr = sgen(f) ?? "";
          const c = sgen.centroid(f);
          const props = (f.properties ?? {}) as Record<string, unknown>;
          return {
            id: String(props.regionId ?? f.id ?? ""),
            name: String(props.name ?? "").replace(" Context", "").replace(" (Burma)", ""),
            path2d: new Path2D(dStr),
            cx: c[0] || 0,
            cy: c[1] || 0
          };
        });
      }
      const nbFill = theme === "dark" ? "#1A1815" : "#E6E1D6";
      const nbStroke = theme === "dark" ? "rgba(180,170,152,0.34)" : "rgba(95,86,74,0.38)";
      const nbLabel = theme === "dark" ? "rgba(190,180,162,0.62)" : "rgba(75,68,58,0.68)";
      ctx.save();
      ctx.setLineDash([4 / k, 3 / k]);
      ctx.lineWidth = 0.85 / k;
      for (const nb of subcontinentPathsRef.current) {
        const ef = extFills?.[nb.id];
        ctx.fillStyle = ef ? ef.color : nbFill;
        ctx.globalAlpha = ef ? 0.58 : 1;
        ctx.fill(nb.path2d);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = ef ? ef.color : nbStroke;
        ctx.stroke(nb.path2d);
      }
      ctx.setLineDash([]);
      ctx.font = `600 ${Math.max(8, 10) / k}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const nb of subcontinentPathsRef.current) {
        const ef = extFills?.[nb.id];
        const label = ef?.label ? `${nb.name} · ${ef.label}` : nb.name;
        if (label && nb.cx > 60 && nb.cx < 1050 && nb.cy > -80 && nb.cy < 920) {
          ctx.fillStyle = ef ? (theme === "dark" ? "#F3EFE6" : "#1C1915") : nbLabel;
          ctx.fillText(label, nb.cx, nb.cy);
        }
      }
      ctx.restore();
    } else if (subcontinentPathsRef.current.length > 0) {
      subcontinentPathsRef.current = [];
    }

    const isRiversLayer = Boolean(
      dataset && "riverCourses" in dataset && Array.isArray(dataset.riverCourses)
    );

    ctx.lineWidth = (isRiversLayer ? 0.45 : 0.65) / k;
    ctx.strokeStyle = strokeCol;

    const normScope = stateScopeCode === "IN-99" ? "IN-01" : stateScopeCode;

    for (const r of compiledRef.current) {
      const customColor = electionFills?.[r.regionId];
      const paint = customColor
        ? { primaryColor: customColor, pattern: "solid" as const, sliceStops: undefined }
        : resolveRegionPaint(
            dataset,
            r.regionId,
            r.stateCode,
            theme,
            unmappedFill,
            disputedStripe,
            activeFilterIds
          );
      const rState = r.stateCode === "IN-99" ? "IN-01" : r.stateCode;
      const dimmedByState = Boolean(normScope && rState !== normScope);
      const dimmedByCompare = Boolean(compareDiffIds && !compareDiffIds.has(r.regionId));
      ctx.fillStyle = paint.primaryColor;
      if (isRiversLayer || dimmedByState || dimmedByCompare) {
        ctx.save();
        ctx.globalAlpha = dimmedByState ? 0.18 : dimmedByCompare ? 0.22 : 0.28;
        ctx.fill(r.path2d);
        ctx.restore();
      } else {
        ctx.fill(r.path2d);
      }

      if (compareDiffIds && compareDiffIds.has(r.regionId)) {
        ctx.save();
        ctx.strokeStyle = theme === "dark" ? "#FBBF24" : "#B45309";
        ctx.lineWidth = 0.85 / k;
        ctx.stroke(r.path2d);
        ctx.restore();
      }

      if (paint.pattern === "split" && paint.sliceStops && paint.sliceStops.length > 1) {
        ctx.save();
        ctx.clip(r.path2d);
        const [minX, minY, maxX, maxY] = r.bbox;
        const width = Math.max(1, maxX - minX);
        let cursorX = minX;
        for (const stop of paint.sliceStops) {
          const sliceW = width * (stop.shareBps / 10000);
          ctx.fillStyle = stop.color;
          ctx.fillRect(cursorX, minY, sliceW, maxY - minY);
          cursorX += sliceW;
        }
        ctx.restore();
      } else if (paint.pattern === "hatched" && hatchPattern) {
        hatchPattern.setTransform(new DOMMatrix().scale(1 / k, 1 / k));
        ctx.fillStyle = hatchPattern;
        ctx.fill(r.path2d);
      }

      if (!showDistrictBorders && paint.pattern !== "split") {
        // Prevent Canvas2D subpixel anti-aliasing seams when district borders are hidden
        ctx.strokeStyle = paint.primaryColor;
        ctx.lineWidth = 0.7 / k;
        ctx.stroke(r.path2d);
      }

      if (r.isPointHint && k < 3.5) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.centroidPx[0], r.centroidPx[1], 3.5 / k, 0, Math.PI * 2);
        ctx.fillStyle = paint.primaryColor;
        ctx.fill();
        ctx.lineWidth = 1 / k;
        ctx.strokeStyle = extStroke;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (showDistrictBorders && districtPath2DRef.current) {
      ctx.save();
      ctx.strokeStyle = strokeCol;
      ctx.globalAlpha = isRiversLayer ? 0.35 : 0.55;
      ctx.lineWidth = (isRiversLayer ? 0.45 : 0.55) / k;
      ctx.stroke(districtPath2DRef.current);
      ctx.restore();
    }

    if (showStateBorders && statePath2DRef.current) {
      ctx.save();
      ctx.strokeStyle = extStroke;
      ctx.lineWidth = (isRiversLayer ? 1.1 : 1.5) / k;
      ctx.globalAlpha = isRiversLayer ? 0.65 : 0.9;
      ctx.stroke(statePath2DRef.current);
      ctx.restore();
    }

    if (externalPath2DRef.current) {
      ctx.strokeStyle = extStroke;
      ctx.lineWidth = 1.6 / k;
      ctx.stroke(externalPath2DRef.current);
    }

    // Render real vector river linework when activeTopo.objects.rivers is present
    if (riverLinesRef.current.length > 0) {
      const riverStroke = theme === "dark" ? "#38BDF8" : "#0284C7";
      const riverGlow = theme === "dark" ? "rgba(56, 189, 248, 0.25)" : "rgba(2, 132, 199, 0.2)";
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const rl of riverLinesRef.current) {
        ctx.strokeStyle = riverGlow;
        ctx.lineWidth = 4.5 / k;
        ctx.stroke(rl.path2d);
        ctx.strokeStyle = riverStroke;
        ctx.lineWidth = 1.6 / k;
        ctx.stroke(rl.path2d);
      }
      ctx.restore();
    }

    // Render flowing river courses when a rivers dataset is active
    if (dataset && "riverCourses" in dataset && Array.isArray(dataset.riverCourses)) {
      const centroidMap = new Map<string, [number, number]>();
      for (const r of compiledRef.current) {
        centroidMap.set(r.regionId, r.centroidPx);
      }

      const riverStroke = theme === "dark" ? "#38BDF8" : "#0284C7";
      const riverCore = theme === "dark" ? "#BAE6FD" : "#7DD3FC";
      const riverGlow = theme === "dark" ? "rgba(56, 189, 248, 0.28)" : "rgba(2, 132, 199, 0.22)";
      const labelBg = theme === "dark" ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.9)";
      const labelBorder = theme === "dark" ? "rgba(56, 189, 248, 0.45)" : "rgba(2, 132, 199, 0.35)";
      const labelFill = theme === "dark" ? "#E0F2FE" : "#0C4A6E";

      for (const course of dataset.riverCourses) {
        if (activeFilterIds.size > 0 && !activeFilterIds.has(course.categoryId)) continue;
        const pts: [number, number][] =
          course.points && course.points.length >= 2
            ? course.points
            : (course.waypoints ?? [])
                .map((id) => centroidMap.get(id))
                .filter((pt): pt is [number, number] => Boolean(pt));
        if (pts.length < 2) continue;

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length - 1; i++) {
          const xc = (pts[i][0] + pts[i + 1][0]) / 2;
          const yc = (pts[i][1] + pts[i + 1][1]) / 2;
          ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last[0], last[1]);

        ctx.strokeStyle = riverGlow;
        ctx.lineWidth = 6 / k;
        ctx.stroke();

        ctx.strokeStyle = riverStroke;
        ctx.lineWidth = 2.4 / k;
        ctx.stroke();

        ctx.strokeStyle = riverCore;
        ctx.lineWidth = 0.8 / k;
        ctx.stroke();

        // Origin spring dot
        ctx.beginPath();
        ctx.arc(pts[0][0], pts[0][1], 2.5 / k, 0, Math.PI * 2);
        ctx.fillStyle = riverCore;
        ctx.fill();

        // Clean pill label at river midpoint
        const mid = pts[Math.floor(pts.length / 2)];
        const fontSize = 10 / k;
        ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const textW = ctx.measureText(course.name).width;
        const padX = 5 / k;
        const padY = 2.5 / k;
        const boxW = textW + padX * 2;
        const boxH = fontSize + padY * 2;
        const boxX = mid[0] - boxW / 2;
        const boxY = mid[1] - boxH - 4 / k;

        ctx.fillStyle = labelBg;
        ctx.strokeStyle = labelBorder;
        ctx.lineWidth = 0.9 / k;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 4 / k);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = labelFill;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(course.name, mid[0], boxY + boxH / 2);
        ctx.restore();
      }
    }

    // Render archival pins for EXT-* subcontinent sites (Mohenjo-daro, Harappa, Taxila, Lumbini, Bolan Pass)
    if (extSites && extSites.length > 0) {
      const pinColor = theme === "dark" ? "#E6B84C" : "#B88A18";
      const labelBg = theme === "dark" ? "rgba(18, 17, 15, 0.88)" : "rgba(250, 248, 243, 0.92)";
      const labelFg = theme === "dark" ? "#F3EFE6" : "#1C1915";
      for (const s of extSites) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4.2 / k, 0, Math.PI * 2);
        ctx.fillStyle = pinColor;
        ctx.fill();
        ctx.lineWidth = 1.1 / k;
        ctx.strokeStyle = labelBg;
        ctx.stroke();

        const fontSize = 9.5 / k;
        ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const tw = ctx.measureText(s.label).width;
        const px = 4 / k;
        const py = 2 / k;
        const bw = tw + px * 2;
        const bh = fontSize + py * 2;
        const bx = s.x - bw / 2;
        const by = s.y - bh - 6 / k;
        ctx.fillStyle = labelBg;
        ctx.strokeStyle = pinColor;
        ctx.lineWidth = 0.8 / k;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 3 / k);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = labelFg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(s.label, s.x, by + bh / 2);
        ctx.restore();
      }
    }

    if (svgGroupRef.current) {
      svgGroupRef.current.setAttribute("transform", `matrix(${k}, 0, 0, ${k}, ${tx}, ${ty})`);
    }
  };

  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady]);

  useEffect(() => {
    if (!flyToRegionId || !containerRef.current || compiledRef.current.length === 0) return;
    const target = compiledRef.current.find((r) => r.regionId === flyToRegionId);
    if (!target) return;
    const el = containerRef.current;
    const w = el.clientWidth || 1000;
    const h = el.clientHeight || 800;
    const [minX, minY, maxX, maxY] = target.bbox;
    const dx = Math.max(12, maxX - minX);
    const dy = Math.max(12, maxY - minY);
    const targetK = Math.max(1.8, Math.min(5.2, Math.min((w * 0.36) / dx, (h * 0.36) / dy)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const targetTx = w / 2 - cx * targetK;
    const targetTy = h / 2 - cy * targetK;

    const start = { ...cameraRef.current };
    const startTs = performance.now();
    const duration = 550;

    if (flyAnimRef.current !== null) cancelAnimationFrame(flyAnimRef.current);
    const step = (now: number) => {
      const t = Math.min(1, (now - startTs) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      cameraRef.current = {
        k: start.k + (targetK - start.k) * ease,
        tx: start.tx + (targetTx - start.tx) * ease,
        ty: start.ty + (targetTy - start.ty) * ease
      };
      drawCanvas();
      if (t < 1) {
        flyAnimRef.current = requestAnimationFrame(step);
      } else {
        flyAnimRef.current = null;
      }
    };
    flyAnimRef.current = requestAnimationFrame(step);
    return () => {
      if (flyAnimRef.current !== null) cancelAnimationFrame(flyAnimRef.current);
    };
  }, [flyToRegionId]);

  useEffect(() => {
    if (!stateScopeCode || !containerRef.current || compiledRef.current.length === 0) return;
    const normScope = stateScopeCode === "IN-99" ? "IN-01" : stateScopeCode;
    const matching = compiledRef.current.filter(
      (r) => (r.stateCode === "IN-99" ? "IN-01" : r.stateCode) === normScope
    );
    if (matching.length === 0) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const r of matching) {
      if (r.bbox[0] < minX) minX = r.bbox[0];
      if (r.bbox[1] < minY) minY = r.bbox[1];
      if (r.bbox[2] > maxX) maxX = r.bbox[2];
      if (r.bbox[3] > maxY) maxY = r.bbox[3];
    }
    const el = containerRef.current;
    const w = el.clientWidth || 1000;
    const h = el.clientHeight || 800;
    const dx = Math.max(20, maxX - minX);
    const dy = Math.max(20, maxY - minY);
    const targetK = Math.max(1.2, Math.min(4.5, Math.min((w * 0.55) / dx, (h * 0.55) / dy)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const targetTx = w / 2 - cx * targetK;
    const targetTy = h / 2 - cy * targetK;

    const start = { ...cameraRef.current };
    const startTs = performance.now();
    const duration = 550;
    if (flyAnimRef.current !== null) cancelAnimationFrame(flyAnimRef.current);
    const step = (now: number) => {
      const t = Math.min(1, (now - startTs) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      cameraRef.current = {
        k: start.k + (targetK - start.k) * ease,
        tx: start.tx + (targetTx - start.tx) * ease,
        ty: start.ty + (targetTy - start.ty) * ease
      };
      drawCanvas();
      if (t < 1) {
        flyAnimRef.current = requestAnimationFrame(step);
      } else {
        flyAnimRef.current = null;
      }
    };
    flyAnimRef.current = requestAnimationFrame(step);
    return () => {
      if (flyAnimRef.current !== null) cancelAnimationFrame(flyAnimRef.current);
    };
  }, [stateScopeCode]);

  drawCanvasRef.current = drawCanvas;

  useEffect(() => {
    scheduleDraw();
  }, [dataset, theme, activeFilterIds, showStateBorders, showDistrictBorders, stateScopeCode, electionFills, compareDiffIds]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        drawCanvasRef.current();
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hitTest = (clientX: number, clientY: number): string | null => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { k, tx, ty } = cameraRef.current;
    const mx = (sx - tx) / k;
    const my = (sy - ty) / k;

    const key = (Math.floor(mx / 32) + 50) * 1000 + (Math.floor(my / 32) + 50);
    const candidates = gridRef.current.get(key) ?? [];
    for (const r of candidates) {
      if (r.isPointHint && k < 3.5) {
        const cx = r.centroidPx[0] * k + tx;
        const cy = r.centroidPx[1] * k + ty;
        if (Math.hypot(sx - cx, sy - cy) <= 22) return r.regionId;
      }
      if (mx < r.bbox[0] || mx > r.bbox[2] || my < r.bbox[1] || my > r.bbox[3]) continue;
      for (const ring of r.rings) {
        if (pointInRing(mx, my, ring)) return r.regionId;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 3) dragRef.current.moved = true;
      cameraRef.current.tx += dx;
      cameraRef.current.ty += dy;
      dragRef.current.startX = e.clientX;
      dragRef.current.startY = e.clientY;
      scheduleDraw();
      return;
    }
    const hit = hitTest(e.clientX, e.clientY);
    if (hit !== hoveredId) setHoveredId(hit);
    if (hit) {
      setTooltipPos({ x: e.clientX, y: e.clientY });
    } else if (tooltipPos !== null) {
      setTooltipPos(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      const hit = hitTest(e.clientX, e.clientY);
      onSelectRegion(hit);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    const nextK = Math.max(0.5, Math.min(16, cameraRef.current.k * factor));
    const ratio = nextK / cameraRef.current.k;
    cameraRef.current.tx = sx - (sx - cameraRef.current.tx) * ratio;
    cameraRef.current.ty = sy - (sy - cameraRef.current.ty) * ratio;
    cameraRef.current.k = nextK;
    scheduleDraw();
  };

  const zoomBy = (factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    const nextK = Math.max(0.5, Math.min(16, cameraRef.current.k * factor));
    const ratio = nextK / cameraRef.current.k;
    cameraRef.current.tx = cx - (cx - cameraRef.current.tx) * ratio;
    cameraRef.current.ty = cy - (cy - cameraRef.current.ty) * ratio;
    cameraRef.current.k = nextK;
    scheduleDraw();
  };

  const hoveredRegion = hoveredId
    ? compiledRef.current.find((r) => r.regionId === hoveredId)
    : null;
  const activeHighlightId = selectedRegionId ?? flyToRegionId;
  const selectedRegion = activeHighlightId
    ? compiledRef.current.find((r) => r.regionId === activeHighlightId)
    : null;
  const hoveredMeta = hoveredId
    ? regionsIndex?.regions[hoveredId] ??
      (electionMeta?.[hoveredId]
        ? { regionId: hoveredId, ...electionMeta[hoveredId] }
        : null)
    : null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 40;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      cameraRef.current.tx += step;
      scheduleDraw();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      cameraRef.current.tx -= step;
      scheduleDraw();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      cameraRef.current.ty += step;
      scheduleDraw();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      cameraRef.current.ty -= step;
      scheduleDraw();
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomBy(1.3);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomBy(0.75);
    } else if (e.key === "0") {
      e.preventDefault();
      fitCamera();
      scheduleDraw();
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="application"
      aria-label="Interactive map of India. Use arrow keys to pan, plus and minus to zoom, 0 to reset view."
      className="relative h-dvh w-full overflow-hidden select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      style={{ contain: "layout style size", touchAction: "none" }}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g ref={svgGroupRef}>
          {hoveredRegion && (
            <path
              d={hoveredRegion.svgPath}
              fill="none"
              stroke="var(--map-district-hover)"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {selectedRegion && (
            <path
              d={selectedRegion.svgPath}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth={2.5}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </g>
      </svg>

      {hoveredMeta && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-3 left-1/2 z-20 hidden -translate-x-1/2 rounded-lg border border-[var(--border-subtle)] bg-surface/90 px-3 py-1 font-mono text-xs text-secondary shadow lg:block"
        >
          {hoveredMeta.regionId} · {hoveredMeta.name.toUpperCase()} · {hoveredMeta.stateName.toUpperCase()}
        </div>
      )}

      {hoveredMeta && tooltipPos && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 rounded-lg border border-[var(--border-subtle)] bg-elevated px-2.5 py-1.5 text-xs shadow-lg"
          style={{
            left: Math.min(tooltipPos.x + 12, (typeof window !== "undefined" ? window.innerWidth : 1280) - 220),
            top: Math.min(tooltipPos.y + 12, (typeof window !== "undefined" ? window.innerHeight : 800) - 80)
          }}
        >
          <p className="font-semibold text-primary">{hoveredMeta.name}</p>
          <p className="text-muted">{hoveredMeta.stateName}</p>
        </div>
      )}

      <div
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        className={`pointer-events-auto absolute bottom-32 z-40 flex-col gap-2 transition-[right] md:bottom-14 ${
          hasOpenDrawer ? "hidden md:flex md:right-[364px] lg:right-[424px]" : "flex right-4"
        }`}
      >
        <button
          type="button"
          onClick={() => zoomBy(1.3)}
          aria-label="Zoom in"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-elevated text-base font-semibold text-primary shadow hover:bg-subtle"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomBy(0.75)}
          aria-label="Zoom out"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-elevated text-base font-semibold text-primary shadow hover:bg-subtle"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => {
            fitCamera();
            scheduleDraw();
          }}
          aria-label="Reset map view"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-elevated text-xs font-medium text-secondary shadow hover:bg-subtle"
        >
          Fit
        </button>
      </div>
    </div>
  );
}
