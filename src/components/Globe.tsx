"use client";
import { useEffect, useRef, useState } from "react";
import { geoContains, geoOrthographic, geoPath, geoGraticule10, geoDistance } from "d3-geo";
import { useGeo, useHydrated, useReducedMotion, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { BY_ID, PLACES } from "@/lib/places";
import { totals } from "@/lib/stats";
import { PageTitle, PlaceSearch } from "./ui";

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export default function Globe() {
  const world = useGeo("world");
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const open = useUi((s) => s.open);
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const rot = useRef<[number, number]>([-10, -25]);
  const zoom = useRef(1);
  const spinning = useRef(true);
  const [size, setSize] = useState(560);
  const [hover, setHover] = useState<string | null>(null);
  const target = useRef<[number, number] | null>(null);
  const drawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize(Math.min(720, Math.max(280, Math.round(e.contentRect.width)))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !world) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = { sea: cssVar("--paper-2"), land: cssVar("--land"), line: cssVar("--land-line"), visited: cssVar("--visited"), lived: cssVar("--lived"), want: cssVar("--want"), ink: cssVar("--ink"), gold: cssVar("--gold") };
    const proj = geoOrthographic().translate([size / 2, size / 2]).clipAngle(90);
    const path = geoPath(proj, ctx);
    const grat = geoGraticule10();
    const smalls = PLACES.filter((p) => !p.onMap || p.area < 2500).filter((p) => p.kind === "country" || p.kind === "territory");
    const e = hydrated ? entries : {};
    const draw = () => {
      proj.scale((size / 2 - 6) * zoom.current).rotate([rot.current[0], rot.current[1]]);
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath();
      path({ type: "Sphere" });
      ctx.fillStyle = colors.sea;
      ctx.fill();
      ctx.beginPath();
      path(grat);
      ctx.strokeStyle = colors.line;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
      for (const f of world) {
        const s = e[f.id as string]?.s;
        ctx.beginPath();
        path(f);
        ctx.fillStyle = s === "visited" ? colors.visited : s === "lived" ? colors.lived : s === "want" ? colors.want : colors.land;
        ctx.globalAlpha = s === "want" ? 0.55 : 1;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = f.id === hover ? colors.gold : colors.line;
        ctx.lineWidth = f.id === hover ? 2 : 0.5;
        ctx.stroke();
      }
      const center: [number, number] = [-rot.current[0], -rot.current[1]];
      for (const p of smalls) {
        const s = e[p.id]?.s;
        if (!s) continue;
        if (geoDistance([p.lng, p.lat], center) > Math.PI / 2) continue;
        const xy = proj([p.lng, p.lat]);
        if (!xy) continue;
        ctx.beginPath();
        ctx.arc(xy[0], xy[1], 3.5, 0, Math.PI * 2);
        ctx.fillStyle = s === "lived" ? colors.lived : s === "want" ? colors.want : colors.visited;
        ctx.fill();
      }
      ctx.beginPath();
      path({ type: "Sphere" });
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };
    drawRef.current = draw;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (target.current) {
        const [tl, tp] = target.current;
        const dl = ((tl - rot.current[0] + 540) % 360) - 180;
        const dp = tp - rot.current[1];
        rot.current = [rot.current[0] + dl * 0.12, rot.current[1] + dp * 0.12];
        if (Math.abs(dl) < 0.3 && Math.abs(dp) < 0.3) target.current = null;
      } else if (spinning.current && !reduced) rot.current = [rot.current[0] + dt * 0.008, rot.current[1]];
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [world, size, entries, hydrated, hover, reduced]);

  // Pointer: drag rotates, tap selects.
  const down = useRef<{ x: number; y: number; r: [number, number]; moved: boolean } | null>(null);
  const pick = (x: number, y: number) => {
    if (!world) return null;
    const proj = geoOrthographic().translate([size / 2, size / 2]).scale((size / 2 - 6) * zoom.current).rotate(rot.current).clipAngle(90);
    const ll = proj.invert?.([x, y]);
    if (!ll) return null;
    const f = world.find((g) => geoContains(g, ll));
    if (f) return f.id as string;
    // nearest small place within ~190 km (0.03 rad)
    let best: string | null = null;
    let bd = 0.03;
    for (const p of PLACES) {
      if (p.kind !== "country" && p.kind !== "territory") continue;
      const d = geoDistance([p.lng, p.lat], ll);
      if (d < bd) {
        bd = d;
        best = p.id;
      }
    }
    return best;
  };
  const rel = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const t = totals(hydrated ? entries : {});
  return (
    <div>
      <PageTitle title="Spin the globe">
        <div className="w-full sm:w-80">
          <PlaceSearch
            onPick={(p) => {
              spinning.current = false;
              target.current = [-p.lng, -p.lat];
              open(p.id);
            }}
          />
        </div>
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div ref={wrap} className="grid place-items-center">
          <canvas
            ref={canvas}
            role="img"
            aria-label={`Globe showing ${t.countries} visited countries. Drag to turn it, tap a country to mark it. Use the search box to reach places by keyboard.`}
            style={{ width: size, height: size }}
            className="cursor-grab touch-none"
            onPointerDown={(e) => {
              spinning.current = false;
              target.current = null;
              (e.target as Element).setPointerCapture(e.pointerId);
              down.current = { x: e.clientX, y: e.clientY, r: [...rot.current] as [number, number], moved: false };
            }}
            onPointerMove={(e) => {
              const d = down.current;
              if (d) {
                const dx = e.clientX - d.x;
                const dy = e.clientY - d.y;
                if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
                const k = 0.35 / zoom.current;
                rot.current = [d.r[0] + dx * k, Math.max(-85, Math.min(85, d.r[1] - dy * k))];
              } else if (e.pointerType === "mouse") {
                const [x, y] = rel(e);
                const id = pick(x, y);
                if (id !== hover) setHover(id);
              }
            }}
            onPointerUp={(e) => {
              const d = down.current;
              down.current = null;
              if (d && !d.moved) {
                const [x, y] = rel(e);
                const id = pick(x, y);
                if (id) open(id);
              }
            }}
            onWheel={(e) => {
              zoom.current = Math.max(0.8, Math.min(6, zoom.current * (e.deltaY < 0 ? 1.12 : 0.89)));
            }}
          />
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn btn-quiet" onClick={() => (zoom.current = Math.min(6, zoom.current * 1.4))}>
              Zoom in
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => (zoom.current = Math.max(0.8, zoom.current / 1.4))}>
              Zoom out
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => (spinning.current = !spinning.current)}>
              Spin
            </button>
          </div>
        </div>
        <aside className="paper-card h-fit p-4">
          <p className="stamp-text text-sm text-ink-2">Hovering</p>
          <p className="min-h-8 text-2xl font-bold">{hover ? BY_ID.get(hover)?.name : "—"}</p>
          <p className="mt-4 text-[15px] text-ink-2">Drag to turn the planet. Tap a country to open it and set Visited, Want to go or Lived. Scroll or use the buttons to zoom.</p>
          <p className="mt-4 text-[15px]">
            <b className="tnum text-visited">{t.countries}</b> countries, <b className="tnum">{t.territories}</b> territories so far.
          </p>
        </aside>
      </div>
    </div>
  );
}
