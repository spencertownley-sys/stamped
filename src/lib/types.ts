export type PlaceKind = "country" | "territory" | "state" | "province";
export type Continent = "Africa" | "Antarctica" | "Asia" | "Europe" | "North America" | "Oceania" | "South America";

export interface Place {
  id: string;
  iso2: string;
  name: string;
  official?: string;
  slug: string;
  kind: PlaceKind;
  parent?: string;
  continent: Continent;
  subregion: string;
  capital?: string;
  lat: number;
  lng: number;
  area: number;
  flag?: string;
  borders: string[];
  landlocked?: boolean;
  languages?: string[];
  currency?: string;
  rarity: 1 | 2 | 3 | 4 | 5;
  dish?: string;
  dishNote?: string;
  bestMonths?: number[];
  fact?: string;
  onMap: boolean;
}

/** visited and lived both count as "been". */
export type Status = "visited" | "want" | "lived";

export interface Entry {
  s: Status;
  /** year of first visit */
  y?: number;
  /** number of visits */
  v?: number;
  /** short note */
  n?: string;
  /** star rating 1-5 */
  r?: number;
  /** tried the signature dish */
  d?: boolean;
  /** last change, epoch ms */
  t: number;
}

export interface Trip {
  id: string;
  name: string;
  start?: string; // yyyy-mm-dd
  end?: string;
  stops: string[];
  note?: string;
}

export interface Goal {
  count: number;
  year: number;
}

export interface Settings {
  name?: string;
  home?: string;
  showTerritories: boolean;
  showSubnational: boolean;
  quickTap: boolean;
  goal?: Goal;
}

export interface AppData {
  version: 1;
  entries: Record<string, Entry>;
  /** dishes tried without visiting, keyed by country id */
  dishes: Record<string, boolean>;
  trips: Trip[];
  settings: Settings;
  quiz: { best: number; correct: number };
  updatedAt: number;
}
