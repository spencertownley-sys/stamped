"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { geoNaturalEarth1, geoPath, geoGraticule10 } from "d3-geo";
import { select } from "d3-selection";
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import { useGeo } from "@/lib/hooks";
import { BY_ID, PLACES } from "@/lib/places";
import type { Entry } from "@/lib/types";

export type FillFn = (id: string) => string;

export const statusFill = (e?: Entry): string =>
  e?.s === "visited" ? "var(--visited)" : e?.s === "lived" ? "var(--lived)" : e?.s === "want" ? "url(#hatch-want)" : "var(--land)";

interface Props {
  fill: FillFn;
  onSelect?: (id: string) => void;
  /** scratch-off mode: dragging over a place calls onScratch */
  scratch?: boolean;
  onScratch?: (id: string) => void;
  showSubnational?: boolean;
  showTerritories?: boolean;
  highlight?: string;
  /** zoom to this place when it changes */
  focusId?: string;
  label?: string;
  className?: string;
  /** a list of [lng, lat] points to draw as a route */
  route?: [number, number][];
  zoomable?: boolean;
  /** Fill drawn for places with no status in scratch mode. */
  aspect?: number;
}

const TINY_PX = 10;

export default function WorldMap({ fill, onSelect, scratch, onScratch, showSubnational, showTerritories = true, highlight, focusId, label = "World map", className, route, zoomable = true, aspect = 0.52 }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [w, setW] = useState(960);
  const [k, setK] = useState(1);
  const world = useGeo("world");
  const na = useGeo("na-admin1", !!showSubnational);
  const h = Math.round(w * (w < 600 ? Math.max(aspect, 0.7) : aspect));

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const projection = useMemo(() => geoNaturalEarth1().fitExtent([[6, 6], [w - 6, h - 6]], { type: "Sphere" }), [w, h]);
  const path = useMemo(() => geoPath(projection), [projection]);

  const shapes = useMemo(() => {
    if (!world) return [];
    const hideCountry = showSubnational ? new Set(["USA", "CAN"]) : new Set<string>();
    return world
      .filter((f) => !hideCountry.has(f.id as string))
      .filter((f) => showTerritories || BY_ID.get(f.id as string)?.kind !== "territory")
      .map((f, i) => {
        const id = f.id as string;
        const [[x0, y0], [x1, y1]] = path.bounds(f);
        return { key: `${id}-${i}`, id, d: path(f) ?? "", tiny: Math.max(x1 - x0, y1 - y0) < TINY_PX };
      });
  }, [world, path, showSubnational, showTerritories]);

  const subShapes = useMemo(() => (showSubnational && na ? na.map((f) => ({ id: f.id as string, d: path(f) ?? "" })) : []), [na, path, showSubnational]);

  const dots = useMemo(() => {
    const tinyIds = new Set(shapes.filter((s) => s.tiny).map((s) => s.id));
    return PLACES.filter((p) => (p.kind === "country" || (p.kind === "territory" && showTerritories)) && (!p.onMap || tinyIds.has(p.id)))
      .map((p) => {
        const xy = projection([p.lng, p.lat]);
        return xy ? { id: p.id, x: xy[0], y: xy[1] } : null;
      })
      .filter((d): d is { id: string; x: number; y: number } => !!d);
  }, [shapes, projection, showTerritories]);

  const outline = useMemo(() => path({ type: "Sphere" }) ?? "", [path]);
  const grat = useMemo(() => path(geoGraticule10()) ?? "", [path]);
  const routeD = useMemo(() => (route && route.length > 1 ? path({ type: "LineString", coordinates: route }) ?? "" : ""), [route, path]);

  // Pan and zoom (off in scratch mode so dragging scratches instead).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !zoomable) return;
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 24])
      .translateExtent([[0, 0], [w, h]])
      .filter((ev: Event & { button?: number; type: string }) => !scratch && (!ev.button || ev.type === "wheel"))
      .on("zoom", (ev) => {
        gRef.current?.setAttribute("transform", ev.transform.toString());
        setK(ev.transform.k);
      });
    zoomRef.current = z;
    select(svg).call(z);
    return () => {
      select(svg).on(".zoom", null);
    };
  }, [w, h, scratch, zoomable]);

  useEffect(() => {
    if (!focusId || !world || !svgRef.current || !zoomRef.current) return;
    const f = world.find((x) => x.id === focusId);
    const p = BY_ID.get(focusId);
    let cx: number, cy: number, scale: number;
    if (f && !shapes.find((s) => s.id === focusId)?.tiny) {
      const [[x0, y0], [x1, y1]] = path.bounds(f);
      scale = Math.min(8, 0.6 / Math.max((x1 - x0) / w, (y1 - y0) / h));
      cx = (x0 + x1) / 2;
      cy = (y0 + y1) / 2;
    } else if (p) {
      const xy = projection([p.lng, p.lat]);
      if (!xy) return;
      [cx, cy] = xy;
      scale = 8;
    } else return;
    scale = Math.max(1, scale);
    const t = zoomIdentity.translate(w / 2 - cx * scale, h / 2 - cy * scale).scale(scale);
    select(svgRef.current).call(zoomRef.current.transform, t);
  }, [focusId, world, path, projection, w, h, shapes]);

  const zoomBy = (f: number) => svgRef.current && zoomRef.current && select(svgRef.current).call(zoomRef.current.scaleBy, f);
  const reset = () => svgRef.current && zoomRef.current && select(svgRef.current).call(zoomRef.current.transform, zoomIdentity);

  const idAt = (x: number, y: number) => (document.elementFromPoint(x, y) as Element | null)?.closest("[data-id]")?.getAttribute("data-id") ?? null;
  const scratching = useRef(false);
  const onPointerDown = (e: React.PointerEvent) => {
    if (!scratch) return;
    scratching.current = true;
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    const id = idAt(e.clientX, e.clientY);
    if (id) onScratch?.(id);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!scratch || !scratching.current) return;
    const id = idAt(e.clientX, e.clientY);
    if (id) onScratch?.(id);
  };
  const stop = () => (scratching.current = false);

  const click = (id: string) => {
    if (!scratch) onSelect?.(id);
  };

  const dotR = Math.max(1.4, 3.6 / Math.sqrt(k));

  return (
    <div ref={wrap} className={`relative w-full ${className ?? ""}`}>
      <svg
        ref={svgRef}
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={label}
        className={`block select-none ${scratch ? "cursor-crosshair touch-none" : zoomable ? "cursor-grab touch-pan-y" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stop}
        onPointerLeave={stop}
      >
        <defs>
          <pattern id="hatch-want" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill="var(--land)" />
            <rect width="2.2" height="5" fill="var(--want)" />
          </pattern>
          <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c9b27a" />
            <stop offset="0.5" stopColor="#eadcb0" />
            <stop offset="1" stopColor="#b3955a" />
          </linearGradient>
          <pattern id="hatch-only-them" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="5" height="5" fill="var(--land)" />
            <rect width="2.2" height="5" fill="var(--want)" />
          </pattern>
        </defs>
        <g ref={gRef}>
          <path d={outline} fill="var(--sea)" stroke="var(--land-line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path d={grat} fill="none" stroke="var(--line)" strokeWidth={0.5} vectorEffect="non-scaling-stroke" opacity={0.6} />
          {shapes.map((s) => {
            const f = fill(s.id);
            const filled = scratch && f === "var(--land)" ? "url(#foil)" : f;
            return (
              <path
                key={s.key}
                data-id={s.id}
                d={s.d}
                fill={filled}
                stroke={highlight === s.id ? "var(--gold)" : "var(--land-line)"}
                strokeWidth={highlight === s.id ? 2.5 : 0.6}
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer transition-[fill] duration-300 hover:brightness-110"
                onClick={() => click(s.id)}
              >
                <title>{BY_ID.get(s.id)?.name}</title>
              </path>
            );
          })}
          {subShapes.map((s) => {
            const f = fill(s.id);
            return (
              <path key={s.id} data-id={s.id} d={s.d} fill={scratch && f === "var(--land)" ? "url(#foil)" : f} stroke="var(--land-line)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" className="cursor-pointer transition-[fill] duration-300 hover:brightness-110" onClick={() => click(s.id)}>
                <title>{BY_ID.get(s.id)?.name}</title>
              </path>
            );
          })}
          {routeD && <path d={routeD} fill="none" stroke="var(--ink)" strokeWidth={2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
          {dots.map((d) => {
            const f = fill(d.id);
            // Unmarked island dots only appear once zoomed in, to keep the world view calm.
            if (f === "var(--land)" && k < 2.5 && !scratch && highlight !== d.id) return null;
            return (
              <circle
                key={d.id}
                data-id={d.id}
                cx={d.x}
                cy={d.y}
                r={highlight === d.id ? dotR * 2 : dotR}
                fill={f === "var(--land)" ? (scratch ? "url(#foil)" : "var(--card)") : f.startsWith("url(#hatch") ? "var(--want)" : f}
                stroke={highlight === d.id ? "var(--gold)" : "var(--ink-2)"}
                strokeWidth={highlight === d.id ? 2 : 0.8}
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer"
                onClick={() => click(d.id)}
              >
                <title>{BY_ID.get(d.id)?.name}</title>
              </circle>
            );
          })}
        </g>
      </svg>
      {!world && <p className="absolute inset-0 grid place-items-center text-ink-2">Unfolding the map…</p>}
      {world && world.length === 0 && <p className="absolute inset-0 grid place-items-center text-ink-2">The map could not load. The list view still works.</p>}
      {zoomable && !scratch && (
        <div className="flex justify-end gap-1 p-2 sm:absolute sm:right-2 sm:bottom-2 sm:flex-col sm:p-0" aria-label="Map zoom">
          <button type="button" className="btn btn-quiet bg-card h-11 w-11 p-0 text-xl" onClick={() => zoomBy(1.6)} aria-label="Zoom in">+</button>
          <button type="button" className="btn btn-quiet bg-card h-11 w-11 p-0 text-xl" onClick={() => zoomBy(1 / 1.6)} aria-label="Zoom out">−</button>
          <button type="button" className="btn btn-quiet bg-card h-11 w-11 p-0 text-xs" onClick={reset} aria-label="Fit map (reset zoom)">Fit</button>
        </div>
      )}
    </div>
  );
}
