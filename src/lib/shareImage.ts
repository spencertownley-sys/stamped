"use client";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { GeoFeature } from "./hooks";
import { BY_ID, COUNTRY_TOTAL } from "./places";
import { byContinent, totals } from "./stats";
import type { Entry } from "./types";

export type ImageFormat = "square" | "story";

// Fixed light palette so shared images look the same everywhere.
const C = { paper: "#f6f1e6", ink: "#1a2238", ink2: "#4a5268", land: "#e2d9c4", line: "#c4b89c", visited: "#c4372c", lived: "#1f5f45", want: "#2457a6", cover: "#5b1a24", gold: "#b98a1b" };

export function renderShareImage(world: GeoFeature[], entries: Record<string, Entry>, name: string | undefined, format: ImageFormat): HTMLCanvasElement {
  const W = 1080;
  const H = format === "story" ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const t = totals(entries);

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  // faint ruled lines
  ctx.strokeStyle = "rgba(26,34,56,0.05)";
  for (let y = 0; y < H; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  // cover band
  ctx.fillStyle = C.cover;
  ctx.fillRect(0, 0, W, format === "story" ? 260 : 150);
  ctx.fillStyle = "#f3e3c3";
  ctx.font = "700 44px 'Barlow Condensed', 'Arial Narrow', sans-serif";
  ctx.fillText("STAMPED", 60, format === "story" ? 120 : 92);
  ctx.font = "500 30px Inter, system-ui, sans-serif";
  ctx.fillText(name ? `${name}'s travel record` : "My travel record", 60, format === "story" ? 180 : 130);

  const mapTop = format === "story" ? 620 : 380;
  const mapH = format === "story" ? 640 : 560;
  const projection = geoNaturalEarth1().fitExtent([[40, mapTop], [W - 40, mapTop + mapH]], { type: "Sphere" });
  const path = geoPath(projection, ctx);
  for (const f of world) {
    const e = entries[f.id as string];
    ctx.beginPath();
    path(f);
    ctx.fillStyle = e?.s === "visited" ? C.visited : e?.s === "lived" ? C.lived : e?.s === "want" ? C.want + "66" : C.land;
    ctx.fill();
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  // dots for small places that are visited
  for (const [id, e] of Object.entries(entries)) {
    const p = BY_ID.get(id);
    if (!p || (p.onMap && p.area > 3000) || !(e.s === "visited" || e.s === "lived")) continue;
    const xy = projection([p.lng, p.lat]);
    if (!xy) continue;
    ctx.beginPath();
    ctx.arc(xy[0], xy[1], 5, 0, Math.PI * 2);
    ctx.fillStyle = e.s === "lived" ? C.lived : C.visited;
    ctx.fill();
  }

  // headline number
  const numY = format === "story" ? 470 : 300;
  ctx.fillStyle = C.ink;
  ctx.font = `800 ${format === "story" ? 200 : 140}px 'Barlow Condensed', 'Arial Narrow', sans-serif`;
  const num = String(t.countries);
  ctx.fillText(num, 60, numY);
  const nw = ctx.measureText(num).width;
  ctx.font = "600 40px Inter, system-ui, sans-serif";
  ctx.fillText(`of ${COUNTRY_TOTAL} countries`, 80 + nw, numY - (format === "story" ? 90 : 60));
  ctx.fillStyle = C.ink2;
  ctx.font = "500 32px Inter, system-ui, sans-serif";
  const extra = [`${t.pct.toFixed(0)}% of the world`, t.territories ? `${t.territories} territories` : "", t.states ? `${t.states} US states` : "", t.provinces ? `${t.provinces} provinces` : ""].filter(Boolean).join(" · ");
  ctx.fillText(extra, 80 + nw, numY - (format === "story" ? 40 : 15));

  if (format === "story") {
    // continent bars
    const rows = byContinent(entries).filter((r) => r.continent !== "Antarctica" || r.been > 0);
    let y = 1360;
    ctx.font = "600 34px Inter, system-ui, sans-serif";
    for (const r of rows) {
      ctx.fillStyle = C.ink;
      ctx.fillText(r.continent, 60, y);
      ctx.textAlign = "right";
      ctx.fillText(`${r.been}/${r.total}`, W - 60, y);
      ctx.textAlign = "left";
      ctx.fillStyle = C.land;
      ctx.fillRect(60, y + 16, W - 120, 16);
      ctx.fillStyle = C.visited;
      ctx.fillRect(60, y + 16, ((W - 120) * r.been) / Math.max(1, r.total), 16);
      y += 82;
    }
  }

  // footer stamp
  ctx.save();
  ctx.translate(W - 170, H - 120);
  ctx.rotate(-0.15);
  ctx.strokeStyle = C.visited;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C.visited;
  ctx.textAlign = "center";
  ctx.font = "700 22px 'Courier Prime', monospace";
  ctx.fillText("STAMPED", 0, -8);
  ctx.font = "700 18px 'Courier Prime', monospace";
  ctx.fillText(String(new Date().getFullYear()), 0, 22);
  ctx.restore();
  ctx.fillStyle = C.ink2;
  ctx.font = "500 26px Inter, system-ui, sans-serif";
  ctx.fillText(`Count your countries at ${window.location.host}`, 60, H - 60);
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("image failed"))), "image/png"));
}
