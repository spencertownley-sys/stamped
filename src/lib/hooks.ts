"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { create } from "zustand";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import { geoArea } from "d3-geo";
import type { Topology, GeometryCollection } from "topojson-specification";
import { useStore } from "./store";

/** True after the persisted store has loaded from localStorage on the client. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useStore.persist.onFinishHydration(cb),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
}

/** UI-only state shared across the app: the place open in the detail sheet, the share dialog. */
interface UiState {
  openId: string | null;
  open: (id: string | null) => void;
  shareOpen: boolean;
  setShareOpen: (v: boolean) => void;
}
export const useUi = create<UiState>((set) => ({
  openId: null,
  open: (openId) => set({ openId }),
  shareOpen: false,
  setShareOpen: (shareOpen) => set({ shareOpen }),
}));

export type GeoFeature = Feature<Geometry, { id: string }>;

/**
 * d3-geo reads polygons on the sphere, where ring direction decides inside from outside. Simplified
 * TopoJSON can come out wound the other way, so flip any polygon that claims more than a hemisphere.
 */
export function fixWinding(g: Geometry): Geometry {
  const fix = (rings: Position[][]) => (geoArea({ type: "Polygon", coordinates: rings }) > 2 * Math.PI ? rings.map((r) => [...r].reverse()) : rings);
  if (g.type === "Polygon") return { ...g, coordinates: fix(g.coordinates) };
  if (g.type === "MultiPolygon") return { ...g, coordinates: g.coordinates.map(fix) };
  return g;
}
const cache: Record<string, Promise<GeoFeature[]>> = {};

function loadGeo(name: "world" | "na-admin1"): Promise<GeoFeature[]> {
  cache[name] ??= fetch(`/geo/${name}.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`map data ${r.status}`);
      return r.json() as Promise<Topology>;
    })
    .then((topo) => {
      const key = Object.keys(topo.objects)[0];
      const fc = feature(topo, topo.objects[key] as GeometryCollection<{ id: string }>) as FeatureCollection<Geometry, { id: string }>;
      return fc.features.map((f) => ({ ...f, geometry: fixWinding(f.geometry), id: String(f.id ?? f.properties.id) }));
    });
  return cache[name];
}

/** Loads map outlines once per session. `null` while loading, `[]` on error. */
export function useGeo(name: "world" | "na-admin1", enabled = true): GeoFeature[] | null {
  const [data, setData] = useState<GeoFeature[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadGeo(name)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData([]));
    return () => {
      alive = false;
    };
  }, [name, enabled]);
  return enabled ? data : [];
}

export function useMediaQuery(q: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(q).matches,
    () => false,
  );
}

/** The URL fragment without "#", kept in sync with hashchange. `null` during server render. */
export function useHash(): string | null {
  return useSyncExternalStore<string | null>(
    (cb) => {
      window.addEventListener("hashchange", cb);
      return () => window.removeEventListener("hashchange", cb);
    },
    () => window.location.hash.slice(1),
    () => null,
  );
}

let today: Date | null = null;
/** Today's date on the client, `null` while prerendering (so pages don't bake in the build date). */
export function useToday(): Date | null {
  return useSyncExternalStore(
    () => () => {},
    () => (today ??= new Date()),
    () => null,
  );
}

/**
 * Modal dialog behaviour: focus the dialog on open, keep Tab inside it, close on Escape,
 * and return focus to whatever had it before.
 */
export function useDialog(ref: React.RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [ref, open, onClose]);
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
