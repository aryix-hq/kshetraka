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
  activeFilterIds: Set<string>;
  onSelectRegion: (regionId: string | null) => void;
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
  activeFilterIds,
  onSelectRegion
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgGroupRef = useRef<SVGGElement>(null);
  const compiledRef = useRef<CompiledRegion[]>([]);
  const externalSvgRef = useRef<string>("");
  const cameraRef = useRef({ k: 1, tx: 0, ty: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    moved: false
  });
  const rafRef = useRef<number | null>(null);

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
    if (!topology) return;
    const districtsObj = topology.objects.districts;
    if (!districtsObj) return;

    const fc = topojson.feature(topology, districtsObj) as unknown as GeoJSON.FeatureCollection;
    const strGen = geoPath();
    const compiled: CompiledRegion[] = [];

    for (const feat of fc.features) {
      const regionId = String(feat.id ?? (feat.properties as Record<string, unknown>)?.regionId ?? "");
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
      compiled.push({
        regionId,
        stateCode: meta?.stateCode,
        path2d: p2d,
        svgPath,
        bbox: [bounds[0][0], bounds[0][1], bounds[1][0], bounds[1][1]],
        rings,
        centroidPx: [centroid[0] || 0, centroid[1] || 0],
        isPointHint: meta?.displayHint === "point-marker-below-zoom"
      });
    }

    compiledRef.current = compiled;
    if (topology.objects.externalBoundary) {
      const ext = topojson.feature(topology, topology.objects.externalBoundary);
      externalSvgRef.current = strGen(ext as unknown as GeoJSON.FeatureCollection) ?? "";
    }
    fitCamera();
    scheduleDraw();
  }, [topology, regionsIndex]);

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

    const hatchPattern = createHatchPattern(ctx, disputedStripe);

    for (const r of compiledRef.current) {
      const paint = resolveRegionPaint(
        dataset,
        r.regionId,
        r.stateCode,
        theme,
        unmappedFill,
        disputedStripe,
        activeFilterIds
      );
      ctx.fillStyle = paint.primaryColor;
      ctx.fill(r.path2d);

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

      ctx.stroke(r.path2d);
    }

    if (externalSvgRef.current) {
      ctx.strokeStyle = extStroke;
      ctx.lineWidth = 1.5 / k;
      ctx.stroke(new Path2D(externalSvgRef.current));
    }

    if (svgGroupRef.current) {
      svgGroupRef.current.setAttribute("transform", `matrix(${k}, 0, 0, ${k}, ${tx}, ${ty})`);
    }
  };

  useEffect(() => {
    scheduleDraw();
  }, [dataset, theme, activeFilterIds]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      scheduleDraw();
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

    for (const r of compiledRef.current) {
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
    setTooltipPos(hit ? { x: e.clientX, y: e.clientY } : null);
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
  const selectedRegion = selectedRegionId
    ? compiledRef.current.find((r) => r.regionId === selectedRegionId)
    : null;
  const hoveredMeta = hoveredId ? regionsIndex?.regions[hoveredId] : null;

  return (
    <div
      ref={containerRef}
      className="relative h-dvh w-full overflow-hidden select-none"
      style={{ contain: "layout style size", touchAction: "none" }}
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

      {hoveredMeta && tooltipPos && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 rounded-lg border border-[var(--border-subtle)] bg-elevated px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: tooltipPos.x + 12, top: tooltipPos.y + 12 }}
        >
          <p className="font-semibold text-primary">{hoveredMeta.name}</p>
          <p className="text-muted">{hoveredMeta.stateName}</p>
        </div>
      )}

      <div className="pointer-events-auto absolute right-4 bottom-12 z-10 flex flex-col gap-2">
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
