import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import { BY_ID } from "./places";
import type { Entry, Status } from "./types";

/** What a share link carries: a name and three id lists. No notes, ratings or trips. */
export interface SharePayload {
  n?: string;
  h?: string;
  v: string[];
  w: string[];
  l: string[];
}

export function toPayload(entries: Record<string, Entry>, name?: string, home?: string): SharePayload {
  const pick = (s: Status) => Object.keys(entries).filter((id) => entries[id].s === s && BY_ID.has(id));
  return { n: name || undefined, h: home || undefined, v: pick("visited"), w: pick("want"), l: pick("lived") };
}

export function encode(p: SharePayload): string {
  return compressToEncodedURIComponent(JSON.stringify(p));
}

export function decode(code: string): SharePayload | null {
  try {
    const raw = code.includes("#") ? code.slice(code.indexOf("#") + 1) : code;
    const json = decompressFromEncodedURIComponent(raw.trim());
    if (!json) return null;
    const p = JSON.parse(json) as Partial<SharePayload>;
    const clean = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === "string" && BY_ID.has(x)) : []);
    return { n: typeof p.n === "string" ? p.n.slice(0, 40) : undefined, h: typeof p.h === "string" && BY_ID.has(p.h) ? p.h : undefined, v: clean(p.v), w: clean(p.w), l: clean(p.l) };
  } catch {
    return null;
  }
}

export function payloadEntries(p: SharePayload): Record<string, Entry> {
  const out: Record<string, Entry> = {};
  for (const id of p.w) out[id] = { s: "want", t: 0 };
  for (const id of p.v) out[id] = { s: "visited", t: 0 };
  for (const id of p.l) out[id] = { s: "lived", t: 0 };
  return out;
}

export function shareUrl(origin: string, p: SharePayload): string {
  return `${origin}/p#${encode(p)}`;
}
