import raw from "@/data/places.json";
import type { Continent, Place } from "./types";

export const PLACES = raw as Place[];
export const BY_ID = new Map(PLACES.map((p) => [p.id, p]));
export const BY_SLUG = new Map(PLACES.map((p) => [p.slug, p]));
export const COUNTRIES = PLACES.filter((p) => p.kind === "country");
export const TERRITORIES = PLACES.filter((p) => p.kind === "territory");
export const SUBNATIONAL = PLACES.filter((p) => p.kind === "state" || p.kind === "province");
export const US_STATES = PLACES.filter((p) => p.kind === "state");
export const CA_PROVINCES = PLACES.filter((p) => p.kind === "province");

export const COUNTRY_TOTAL = COUNTRIES.length; // 195

export const CONTINENTS: Continent[] = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania", "Antarctica"];

/** Earth's land area in km², used for "land area covered". */
export const EARTH_LAND_KM2 = 148_940_000;

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Small and island nations, the hardest stamps to collect. */
export const MICROSTATES: { group: string; ids: string[] }[] = [
  { group: "European microstates", ids: ["AND", "LIE", "MCO", "SMR", "VAT", "MLT"] },
  { group: "Pacific islands", ids: ["FJI", "KIR", "MHL", "FSM", "NRU", "PLW", "WSM", "SLB", "TON", "TUV", "VUT"] },
  { group: "Caribbean islands", ids: ["ATG", "BHS", "BRB", "DMA", "GRD", "KNA", "LCA", "VCT", "TTO"] },
  { group: "Indian Ocean and Atlantic islands", ids: ["MDV", "MUS", "SYC", "COM", "CPV", "STP"] },
  { group: "City-states and small kingdoms", ids: ["SGP", "BRN", "BHR"] },
];

export function place(id: string): Place | undefined {
  return BY_ID.get(id);
}

export function kindLabel(p: Place): string {
  switch (p.kind) {
    case "country":
      return "Country";
    case "territory":
      return p.parent ? `Territory of ${BY_ID.get(p.parent)?.name ?? p.parent}` : "Territory or disputed region";
    case "state":
      return "US state";
    case "province":
      return "Canadian province or territory";
  }
}

export function flagOf(p: Place): string {
  if (p.flag) return p.flag;
  return p.kind === "state" ? "🇺🇸" : p.kind === "province" ? "🇨🇦" : "🏳️";
}
