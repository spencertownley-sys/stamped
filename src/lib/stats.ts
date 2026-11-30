import { BY_ID, CONTINENTS, COUNTRIES, COUNTRY_TOTAL, EARTH_LAND_KM2, MICROSTATES, PLACES, SUBNATIONAL, TERRITORIES, US_STATES, CA_PROVINCES } from "./places";
import { antipode, distanceKm } from "./geo";
import type { AppData, Continent, Entry, Place } from "./types";

type Entries = Record<string, Entry>;
const been = (e?: Entry) => e?.s === "visited" || e?.s === "lived";

export const beenIds = (entries: Entries, list: Place[] = PLACES) => list.filter((p) => been(entries[p.id])).map((p) => p.id);
export const wantIds = (entries: Entries, list: Place[] = PLACES) => list.filter((p) => entries[p.id]?.s === "want").map((p) => p.id);

export interface Totals {
  countries: number;
  territories: number;
  states: number;
  provinces: number;
  want: number;
  lived: number;
  pct: number;
}

export function totals(entries: Entries): Totals {
  const countries = beenIds(entries, COUNTRIES).length;
  return {
    countries,
    territories: beenIds(entries, TERRITORIES).length,
    states: beenIds(entries, US_STATES).length,
    provinces: beenIds(entries, CA_PROVINCES).length,
    want: wantIds(entries).length,
    lived: PLACES.filter((p) => entries[p.id]?.s === "lived").length,
    pct: (countries / COUNTRY_TOTAL) * 100,
  };
}

export interface ContinentRow {
  continent: Continent;
  been: number;
  total: number;
}

/** Per-continent progress over the 195 countries; Antarctica counts the territory. */
export function byContinent(entries: Entries): ContinentRow[] {
  return CONTINENTS.map((continent) => {
    const list = continent === "Antarctica" ? TERRITORIES.filter((p) => p.continent === "Antarctica") : COUNTRIES.filter((p) => p.continent === continent);
    return { continent, been: beenIds(entries, list).length, total: list.length };
  });
}

export function landArea(entries: Entries): { km2: number; pct: number } {
  const km2 = [...COUNTRIES, ...TERRITORIES].filter((p) => been(entries[p.id])).reduce((s, p) => s + p.area, 0);
  return { km2, pct: (km2 / EARTH_LAND_KM2) * 100 };
}

export const RARITY_POINTS = [0, 1, 2, 4, 8, 16];
export const RARITY_LABEL = ["", "Very popular", "Popular", "Moderate", "Rarely visited", "Very rarely visited"];

export function rarity(entries: Entries): { score: number; rarest?: Place; avg: number } {
  const list = [...COUNTRIES, ...TERRITORIES].filter((p) => been(entries[p.id]));
  const score = list.reduce((s, p) => s + RARITY_POINTS[p.rarity], 0);
  const rarest = [...list].sort((a, b) => b.rarity - a.rarity || a.area - b.area)[0];
  return { score, rarest, avg: list.length ? list.reduce((s, p) => s + p.rarity, 0) / list.length : 0 };
}

export function farthest(entries: Entries, homeId?: string): { place: Place; km: number } | null {
  const home = homeId ? BY_ID.get(homeId) : undefined;
  if (!home) return null;
  let best: { place: Place; km: number } | null = null;
  for (const p of [...COUNTRIES, ...TERRITORIES, ...SUBNATIONAL]) {
    if (!been(entries[p.id]) || p.id === home.id) continue;
    const km = distanceKm(home, p);
    if (!best || km > best.km) best = { place: p, km };
  }
  return best;
}

export function antipodeInfo(entries: Entries, homeId?: string) {
  const home = homeId ? BY_ID.get(homeId) : undefined;
  if (!home) return null;
  const point = antipode(home);
  const ranked = [...COUNTRIES, ...TERRITORIES].map((p) => ({ place: p, km: distanceKm(point, p) })).sort((a, b) => a.km - b.km);
  const nearest = ranked[0];
  const closestBeen = ranked.find((r) => been(entries[r.place.id]));
  return { home, point, nearest, closestBeen, reached: !!closestBeen && closestBeen.km < 2000 };
}

export interface Suggestion {
  place: Place;
  score: number;
  reasons: string[];
}

/** Ranks unvisited countries: neighbours of places you've been, continents you're close to finishing, bucket list, good season. */
export function suggestions(entries: Entries, month = new Date().getMonth() + 1, limit = 6): Suggestion[] {
  const cont = new Map(byContinent(entries).map((r) => [r.continent, r]));
  const out: Suggestion[] = [];
  for (const p of COUNTRIES) {
    if (been(entries[p.id])) continue;
    const reasons: string[] = [];
    let score = 0;
    const nb = p.borders.filter((b) => been(entries[b]));
    if (nb.length) {
      score += 3 * Math.min(nb.length, 3);
      reasons.push(`Borders ${nb.slice(0, 2).map((b) => BY_ID.get(b)?.name).join(" and ")}${nb.length > 2 ? ` +${nb.length - 2}` : ""}`);
    }
    if (entries[p.id]?.s === "want") {
      score += 4;
      reasons.push("On your bucket list");
    }
    const c = cont.get(p.continent);
    if (c && c.been > 0) {
      const left = c.total - c.been;
      if (left <= 5) {
        score += 4;
        reasons.push(`${left} left to finish ${p.continent}`);
      } else score += (c.been / c.total) * 2;
    }
    if (p.bestMonths?.includes(month)) {
      score += 1;
      reasons.push("Good time to go now");
    }
    if (score > 0) out.push({ place: p, score, reasons });
  }
  if (!out.length) {
    // Brand new users: easy, popular first stamps.
    return COUNTRIES.filter((p) => p.rarity === 1)
      .slice(0, limit)
      .map((p) => ({ place: p, score: 1, reasons: ["A popular first stamp"] }));
  }
  return out.sort((a, b) => b.score - a.score || a.place.rarity - b.place.rarity).slice(0, limit);
}

export function microstateProgress(entries: Entries) {
  return MICROSTATES.map((g) => ({ ...g, been: g.ids.filter((id) => been(entries[id])) }));
}

export interface Badge {
  id: string;
  name: string;
  desc: string;
  earned: boolean;
  progress?: [number, number];
}

const has = (entries: Entries, ids: string[]) => ids.filter((id) => been(entries[id])).length;
const set = (id: string, name: string, desc: string, entries: Entries, ids: string[]): Badge => {
  const n = has(entries, ids);
  return { id, name, desc, earned: n === ids.length, progress: [n, ids.length] };
};

export function badges(data: AppData): Badge[] {
  const { entries } = data;
  const t = totals(entries);
  const beenPlaces = PLACES.filter((p) => been(entries[p.id]));
  const conts = new Set(beenPlaces.map((p) => p.continent));
  const north = beenPlaces.some((p) => p.lat > 0);
  const south = beenPlaces.some((p) => p.lat < 0);
  const east = beenPlaces.some((p) => p.lng > 0);
  const west = beenPlaces.some((p) => p.lng < 0);
  const dishCount = dishesTried(data).length;
  const goal = data.settings.goal;
  const milestones: [number, string][] = [
    [1, "First stamp"],
    [10, "Ten countries"],
    [25, "Quarter century"],
    [50, "Fifty club"],
    [100, "Centurion"],
    [150, "Globetrotter"],
    [COUNTRY_TOTAL, "Every country on Earth"],
  ];
  const list: Badge[] = milestones.map(([n, name]) => ({ id: `count-${n}`, name, desc: `Visit ${n} ${n === 1 ? "country" : "countries"}`, earned: t.countries >= n, progress: [Math.min(t.countries, n), n] }));
  list.push(
    { id: "continents", name: "All seven continents", desc: "Set foot on every continent, Antarctica included", earned: conts.size === 7, progress: [conts.size, 7] },
    { id: "hemispheres", name: "Four hemispheres", desc: "North, south, east and west of the lines", earned: north && south && east && west, progress: [+north + +south + +east + +west, 4] },
    set("g7", "G7 tour", "Every G7 country", entries, ["CAN", "FRA", "DEU", "ITA", "JPN", "GBR", "USA"]),
    set("nordic", "Nordic set", "Denmark, Finland, Iceland, Norway and Sweden", entries, ["DNK", "FIN", "ISL", "NOR", "SWE"]),
    set("micro-eu", "Tiny Europe", "All six European microstates", entries, MICROSTATES[0].ids),
    set("giants", "Land giants", "The six largest countries", entries, ["RUS", "CAN", "CHN", "USA", "BRA", "AUS"]),
    set("baltics", "Baltic run", "Estonia, Latvia and Lithuania", entries, ["EST", "LVA", "LTU"]),
    set("benelux", "Benelux", "Belgium, Netherlands and Luxembourg", entries, ["BEL", "NLD", "LUX"]),
    { id: "islands", name: "Island hopper", desc: "Five small island nations", earned: microstateProgress(entries).slice(1).reduce((s, g) => s + g.been.length, 0) >= 5, progress: [Math.min(5, microstateProgress(entries).slice(1).reduce((s, g) => s + g.been.length, 0)), 5] },
    { id: "rare", name: "Off the beaten path", desc: "Visit a very rarely visited place", earned: beenPlaces.some((p) => p.rarity === 5 && p.kind !== "state" && p.kind !== "province") },
    { id: "lived", name: "Lived abroad", desc: "Lived in two or more countries", earned: COUNTRIES.filter((p) => entries[p.id]?.s === "lived").length >= 2, progress: [Math.min(2, COUNTRIES.filter((p) => entries[p.id]?.s === "lived").length), 2] },
    { id: "food", name: "Food passport", desc: "Try ten signature dishes", earned: dishCount >= 10, progress: [Math.min(dishCount, 10), 10] },
    { id: "quiz", name: "Map scholar", desc: "Answer 50 quiz questions correctly", earned: data.quiz.correct >= 50, progress: [Math.min(data.quiz.correct, 50), 50] },
  );
  for (const c of CONTINENTS.filter((c) => c !== "Antarctica")) {
    const ids = COUNTRIES.filter((p) => p.continent === c).map((p) => p.id);
    list.push(set(`all-${c}`, `All of ${c}`, `Every country in ${c}`, entries, ids));
  }
  if (data.settings.showSubnational) {
    list.push(set("us50", "Fifty states", "All 50 US states", entries, US_STATES.filter((p) => p.id !== "US-DC").map((p) => p.id)));
    list.push(set("ca13", "Coast to coast to coast", "All 13 Canadian provinces and territories", entries, CA_PROVINCES.map((p) => p.id)));
  }
  if (goal) list.push({ id: "goal", name: "Goal reached", desc: `${goal.count} countries by ${goal.year}`, earned: t.countries >= goal.count, progress: [Math.min(t.countries, goal.count), goal.count] });
  return list;
}

export function dishesTried(data: AppData): string[] {
  return COUNTRIES.filter((p) => data.entries[p.id]?.d || data.dishes[p.id]).map((p) => p.id);
}

export function goalPace(data: AppData, today = new Date()) {
  const goal = data.settings.goal;
  if (!goal) return null;
  const have = totals(data.entries).countries;
  const left = Math.max(0, goal.count - have);
  const yearsLeft = Math.max(0, goal.year - today.getFullYear()) + (1 - today.getMonth() / 12);
  return { have, left, perYear: yearsLeft > 0 ? left / yearsLeft : left, done: left === 0 };
}

/** Countries (and territories) grouped by the year of first visit. */
export function byYear(entries: Entries): { year: number | null; ids: string[] }[] {
  const map = new Map<number | null, string[]>();
  for (const p of [...COUNTRIES, ...TERRITORIES]) {
    const e = entries[p.id];
    if (!been(e)) continue;
    const y = e?.y ?? null;
    map.set(y, [...(map.get(y) ?? []), p.id]);
  }
  return [...map.entries()].map(([year, ids]) => ({ year, ids })).sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
}

export function yearInReview(data: AppData, year: number) {
  const ids = byYear(data.entries).find((g) => g.year === year)?.ids ?? [];
  const places = ids.map((id) => BY_ID.get(id)!).filter(Boolean);
  const before = byYear(data.entries).filter((g) => g.year !== null && g.year < year).reduce((s, g) => s + g.ids.filter((id) => BY_ID.get(id)?.kind === "country").length, 0);
  const trips = data.trips.filter((t) => t.start?.startsWith(String(year)) || t.end?.startsWith(String(year)));
  const conts = [...new Set(places.map((p) => p.continent))];
  const home = data.settings.home ? BY_ID.get(data.settings.home) : undefined;
  const far = home ? [...places].sort((a, b) => distanceKm(home, b) - distanceKm(home, a))[0] : undefined;
  const rarest = [...places].sort((a, b) => b.rarity - a.rarity)[0];
  const topRated = [...places].filter((p) => data.entries[p.id]?.r).sort((a, b) => (data.entries[b.id]!.r ?? 0) - (data.entries[a.id]!.r ?? 0))[0];
  return { year, places, newCountries: places.filter((p) => p.kind === "country").length, before, trips, conts, far, farKm: far && home ? distanceKm(home, far) : 0, rarest, topRated };
}

export function yearsWithVisits(entries: Entries): number[] {
  return byYear(entries)
    .map((g) => g.year)
    .filter((y): y is number => y !== null);
}
