"use client";
import { useMemo } from "react";
import { geoAzimuthalEqualArea, geoPath, geoOrthographic } from "d3-geo";
import { useGeo } from "@/lib/hooks";
import { BY_ID } from "@/lib/places";

/** The outline of one place, drawn on its own. Small islands get a locator globe instead. */
export default function Silhouette({ id, size = 220, color = "var(--ink)" }: { id: string; size?: number; color?: string }) {
  const world = useGeo("world");
  const na = useGeo("na-admin1", id.includes("-"));
  const d = useMemo(() => {
    const parts = (id.includes("-") ? na : world)?.filter((x) => x.id === id) ?? [];
    if (!parts.length) return null;
    const f = { type: "FeatureCollection" as const, features: parts };
    // An equal-area projection centred on the place keeps shapes true, even ones that cross the antimeridian.
    const p = BY_ID.get(id);
    const proj = geoAzimuthalEqualArea().rotate([-(p?.lng ?? 0), -(p?.lat ?? 0)]).fitExtent([[8, 8], [size - 8, size - 8]], f);
    const path = geoPath(proj);
    const [[x0, y0], [x1, y1]] = path.bounds(f);
    if (Math.max(x1 - x0, y1 - y0) < 4) return null;
    return path(f);
  }, [world, na, id, size]);
  const p = BY_ID.get(id);
  const globe = useMemo(() => {
    if (d || !p) return null;
    const proj = geoOrthographic().rotate([-p.lng, -p.lat]).fitExtent([[10, 10], [size - 10, size - 10]], { type: "Sphere" });
    const path = geoPath(proj);
    return { sphere: path({ type: "Sphere" }) ?? "", land: world?.map((f) => path(f) ?? "").join("") ?? "", xy: proj([p.lng, p.lat]) };
  }, [d, p, world, size]);
  if (!world) return <div style={{ width: size, height: size }} />;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden className="max-w-full">
      {d && <path d={d} fill={color} />}
      {globe && (
        <>
          <path d={globe.sphere} fill="var(--paper-2)" stroke="var(--land-line)" />
          <path d={globe.land} fill="var(--land)" stroke="var(--land-line)" strokeWidth={0.5} />
          {globe.xy && <circle cx={globe.xy[0]} cy={globe.xy[1]} r={7} fill={color} stroke="var(--card)" strokeWidth={2} />}
        </>
      )}
    </svg>
  );
}
