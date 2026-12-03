import { describe, expect, it } from "vitest";
import { COUNTRIES, COUNTRY_TOTAL, TERRITORIES, US_STATES, CA_PROVINCES } from "./places";
import { badges, byContinent, farthest, landArea, rarity, suggestions, totals, antipodeInfo, byYear, goalPace } from "./stats";
import { decode, encode, payloadEntries, toPayload } from "./share";
import { antipode, distanceKm } from "./geo";
import { emptyData } from "./store";
import type { Entry } from "./types";

const e = (s: Entry["s"], y?: number): Entry => ({ s, y, t: 1 });

describe("catalogue", () => {
  it("has 195 countries: 193 UN members plus Vatican City and Palestine", () => {
    expect(COUNTRY_TOTAL).toBe(195);
    expect(COUNTRIES.some((p) => p.id === "VAT")).toBe(true);
    expect(COUNTRIES.some((p) => p.id === "PSE")).toBe(true);
    expect(COUNTRIES.some((p) => p.id === "TWN")).toBe(false);
  });
  it("tracks territories, 50 states + DC and 13 Canadian provinces separately", () => {
    expect(TERRITORIES.find((p) => p.id === "GRL")?.parent).toBe("DNK");
    expect(US_STATES).toHaveLength(51);
    expect(CA_PROVINCES).toHaveLength(13);
  });
  it("gives every country the extras used by the food passport and best-time features", () => {
    const missing = COUNTRIES.filter((p) => !p.dish || !p.bestMonths?.length || !p.fact);
    expect(missing.map((p) => p.id)).toEqual([]);
  });
});

describe("stats", () => {
  const entries = { FRA: e("visited", 2015), DEU: e("lived", 2018), JPN: e("want"), GRL: e("visited", 2019), "US-CA": e("visited") };
  it("counts visited and lived as been, keeps territories and states separate", () => {
    const t = totals(entries);
    expect(t).toMatchObject({ countries: 2, territories: 1, states: 1, want: 1, lived: 1 });
    expect(t.pct).toBeCloseTo((2 / 195) * 100);
  });
  it("computes continent progress", () => {
    const eu = byContinent(entries).find((r) => r.continent === "Europe")!;
    expect(eu.been).toBe(2);
    expect(eu.total).toBeGreaterThan(40);
  });
  it("sums land area of countries and territories", () => {
    const a = landArea(entries);
    expect(a.km2).toBeGreaterThan(2_500_000); // Greenland alone is ~2.17M km²
    expect(a.pct).toBeGreaterThan(1);
  });
  it("scores rarity higher for rarely visited places", () => {
    expect(rarity({ TUV: e("visited") }).score).toBeGreaterThan(rarity({ FRA: e("visited") }).score);
  });
  it("finds the farthest place from home", () => {
    const f = farthest({ AUS: e("visited"), CAN: e("visited") }, "GBR");
    expect(f?.place.id).toBe("AUS");
  });
  it("suggests neighbours of visited countries", () => {
    const ids = suggestions({ FRA: e("visited") }, 6, 10).map((s) => s.place.id);
    expect(ids).toEqual(expect.arrayContaining(["BEL"]));
  });
  it("finds the antipode of home", () => {
    const a = antipodeInfo({}, "ESP");
    expect(a?.nearest.place.id).toBe("NZL");
  });
  it("groups by first-visit year with unknown years last", () => {
    expect(byYear(entries).map((g) => g.year)).toEqual([2015, 2018, 2019]);
  });
  it("awards milestone badges", () => {
    const b = badges({ ...emptyData(), entries });
    expect(b.find((x) => x.id === "count-1")?.earned).toBe(true);
    expect(b.find((x) => x.id === "count-10")?.earned).toBe(false);
  });
  it("works out goal pace", () => {
    const d = { ...emptyData(), entries, settings: { ...emptyData().settings, goal: { count: 12, year: 2030 } } };
    const g = goalPace(d, new Date("2026-01-01"))!;
    expect(g.left).toBe(10);
    expect(g.perYear).toBeCloseTo(2, 0);
  });
});

describe("geo", () => {
  it("measures distance", () => {
    expect(distanceKm({ lat: 51.5, lng: -0.12 }, { lat: 48.86, lng: 2.35 })).toBeGreaterThan(330);
    expect(antipode({ lat: 40, lng: -4 })).toEqual({ lat: -40, lng: 176 });
  });
});

describe("share links", () => {
  it("round-trips and drops unknown ids", () => {
    const p = toPayload({ FRA: e("visited"), DEU: e("lived"), JPN: e("want") }, "Sam", "USA");
    const back = decode(encode(p))!;
    expect(back).toEqual(p);
    expect(payloadEntries(back).DEU.s).toBe("lived");
    expect(decode("garbage!!")).toBeNull();
  });
});

describe("map geometry", () => {
  it("has no shape that d3 would read as covering more than a hemisphere", async () => {
    const fs = await import("node:fs");
    const { feature } = await import("topojson-client");
    const { geoArea } = await import("d3-geo");
    const { fixWinding } = await import("./hooks");
    for (const name of ["world", "na-admin1"]) {
      const topo = JSON.parse(fs.readFileSync(`public/geo/${name}.json`, "utf8"));
      const fc = feature(topo, topo.objects[Object.keys(topo.objects)[0]]) as unknown as GeoJSON.FeatureCollection;
      const big = fc.features.filter((f) => geoArea({ ...f, geometry: fixWinding(f.geometry) }) > 2 * Math.PI).map((f) => f.id);
      expect(big).toEqual([]);
    }
  });
});

describe("analytics", () => {
  it("sends events only from the production host unless a key is configured", async () => {
    const { analyticsKey } = await import("./analytics");
    expect(analyticsKey("stamped-murex.vercel.app")).toMatch(/^phc_/);
    expect(analyticsKey("localhost:3000")).toBeUndefined();
    expect(analyticsKey("stamped-git-main-spencer-s-projects18.vercel.app")).toBeUndefined();
  });

  it("never sends share-link fragments, profile usernames or sign-in codes", async () => {
    const { sanitizeEvent, sanitizeUrl } = await import("./analytics");
    expect(sanitizeUrl("https://stamped-murex.vercel.app/p#N4IgdghgtgpiBcIDGAnAlgBwDYgL5A")).toBe("https://stamped-murex.vercel.app/p");
    expect(sanitizeUrl("https://stamped-murex.vercel.app/compare#abc")).toBe("https://stamped-murex.vercel.app/compare");
    expect(sanitizeUrl("https://stamped-murex.vercel.app/u/alice")).toBe("https://stamped-murex.vercel.app/u/[username]");
    expect(sanitizeUrl("/u/alice")).toBe("/u/[username]");
    expect(sanitizeUrl("https://stamped-murex.vercel.app/settings?code=abc123")).toBe("https://stamped-murex.vercel.app/settings");
    expect(sanitizeUrl("https://stamped-murex.vercel.app/list?utm_source=x&code=abc")).toBe("https://stamped-murex.vercel.app/list?utm_source=x");
    expect(sanitizeUrl("https://stamped-murex.vercel.app/countries/japan")).toBe("https://stamped-murex.vercel.app/countries/japan");
    expect(sanitizeUrl("Chrome")).toBe("Chrome");

    const event = {
      uuid: "1",
      event: "$pageview",
      properties: {
        $current_url: "https://stamped-murex.vercel.app/p#payload",
        $pathname: "/u/alice",
        $referrer: "https://stamped-murex.vercel.app/u/bob#x",
        $browser: "Chrome",
      },
      $set_once: { $initial_current_url: "https://stamped-murex.vercel.app/p#payload" },
    };
    const out = sanitizeEvent(event as never);
    expect(out?.properties).toMatchObject({
      $current_url: "https://stamped-murex.vercel.app/p",
      $pathname: "/u/[username]",
      $referrer: "https://stamped-murex.vercel.app/u/[username]",
      $browser: "Chrome",
    });
    expect(out?.$set_once).toEqual({ $initial_current_url: "https://stamped-murex.vercel.app/p" });
    expect(JSON.stringify(out)).not.toContain("payload");
  });
});

describe("accounts and sync", () => {
  it("connects to Supabase only on the production host unless configured", async () => {
    const { supabaseConfig } = await import("./sync");
    expect(supabaseConfig("stamped-murex.vercel.app")?.url).toMatch(/^https:\/\/.+\.supabase\.co$/);
    expect(supabaseConfig("localhost:3000")).toBeNull();
  });

  it("treats NEXT_PUBLIC_PRODUCTION_HOST as the production host list, defaulting to the vercel.app host", async () => {
    const { isProductionHost, PRODUCTION_HOSTS } = await import("./site");
    expect(PRODUCTION_HOSTS).toEqual(["stamped-murex.vercel.app"]);
    expect(isProductionHost("stamped-murex.vercel.app")).toBe(true);
    expect(isProductionHost("localhost:3000")).toBe(false);
  });
});
