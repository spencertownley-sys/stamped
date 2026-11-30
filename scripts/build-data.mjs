// Builds the place catalogue and simplified map geometry used by the app.
// Run with: npm run data
// Sources: world-countries (ODbL 1.0, so src/data/places.json is ODbL too), world-atlas / Natural Earth (public domain).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { geoArea, geoCentroid } from "d3-geo";
import mapshaper from "mapshaper";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const countries = require("world-countries/countries.json");
const world50 = require("world-atlas/countries-50m.json");
const extrasPath = path.join(root, "data-src/country-extras.json");
const extras = fs.existsSync(extrasPath) ? JSON.parse(fs.readFileSync(extrasPath, "utf8")) : {};

const EXTRA_SOVEREIGN = new Set(["VAT", "PSE"]); // UN observer states counted in the 195
const PARENT = {
  ABW: "NLD", AIA: "GBR", ALA: "FIN", ASM: "USA", ATF: "FRA", BLM: "FRA", SHN: "GBR", BMU: "GBR",
  COK: "NZL", CUW: "NLD", CYM: "GBR", FLK: "GBR", FRO: "DNK", GGY: "GBR", GRL: "DNK", GUM: "USA",
  HKG: "CHN", HMD: "AUS", IMN: "GBR", IOT: "GBR", JEY: "GBR", MAC: "CHN", MAF: "FRA", MNP: "USA",
  MSR: "GBR", NCL: "FRA", NFK: "AUS", NIU: "NZL", PCN: "GBR", PRI: "USA", PYF: "FRA", SGS: "GBR",
  SPM: "FRA", SXM: "NLD", TCA: "GBR", VGB: "GBR", VIR: "USA", WLF: "FRA", BES: "NLD", BVT: "NOR",
  CCK: "AUS", CXR: "AUS", GIB: "GBR", GLP: "FRA", GUF: "FRA", MTQ: "FRA", MYT: "FRA", REU: "FRA",
  SJM: "NOR", TKL: "NZL",
};
const DROP = new Set(["UMI"]); // uninhabited US minor outlying islands
// Natural Earth shapes with no ISO id: fold into the place they are counted with.
const NAMED_GEOMS = { Somaliland: "SOM", "N. Cyprus": "CYP", Kosovo: "UNK" };

function continentOf(c) {
  if (c.region === "Americas") return c.subregion === "South America" ? "South America" : "North America";
  if (c.region === "Antarctic") return "Antarctica";
  return c.region; // Africa, Asia, Europe, Oceania
}
const slugify = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const byNum = new Map(countries.map((c) => [c.ccn3, c]));
const places = [];
for (const c of countries) {
  if (DROP.has(c.cca3)) continue;
  const sovereign = c.unMember || EXTRA_SOVEREIGN.has(c.cca3);
  const x = extras[c.cca3] || {};
  places.push({
    id: c.cca3,
    iso2: c.cca2,
    name: c.name.common,
    official: c.name.official,
    slug: slugify(c.name.common),
    kind: sovereign ? "country" : "territory",
    parent: sovereign ? undefined : PARENT[c.cca3],
    continent: continentOf(c),
    subregion: c.subregion || c.region,
    capital: c.capital?.[0],
    lat: +c.latlng[0].toFixed(3),
    lng: +c.latlng[1].toFixed(3),
    area: Math.round(c.area),
    flag: c.flag,
    borders: c.borders || [],
    landlocked: c.landlocked,
    languages: Object.values(c.languages || {}).slice(0, 3),
    currency: Object.values(c.currencies || {})[0]?.name,
    ...(sovereign
      ? { rarity: x.rarity ?? 3, dish: x.dish, dishNote: x.dishNote, bestMonths: x.bestMonths, fact: x.fact }
      : { rarity: x.rarity ?? 4 }),
  });
}

// --- World geometry: tag every shape with its cca3 id, simplify, write topojson.
const worldFc = feature(world50, world50.objects.countries);
const onMap = new Set();
worldFc.features = worldFc.features
  .map((f) => {
    const id = byNum.get(f.id)?.cca3 ?? NAMED_GEOMS[f.properties.name];
    if (!id || DROP.has(id)) return null;
    onMap.add(id);
    return { type: "Feature", id, properties: { id }, geometry: f.geometry };
  })
  .filter(Boolean);

// No -dissolve: mapshaper dissolves on a plane, which invents edges across the antimeridian (Russia, Fiji).
// A few places therefore have more than one feature with the same id (Somalia + Somaliland, Cyprus + N. Cyprus).
async function toTopo(fc, name, pct, out) {
  const input = { [`${name}.json`]: JSON.stringify(fc) };
  const cmd = `-i ${name}.json -simplify ${pct}% keep-shapes -o format=topojson quantization=1e5 id-field=id ${name}.out.json`;
  const result = await mapshaper.applyCommands(cmd, input);
  const buf = result[`${name}.out.json`];
  fs.writeFileSync(out, buf);
  return buf.length;
}

const worldBytes = await toTopo(worldFc, "world", 45, path.join(root, "public/geo/world.json"));

// --- US states and Canadian provinces.
const raw = JSON.parse(fs.readFileSync(path.join(root, "data-src/ne_50m_admin1_raw.geojson"), "utf8"));
const subFeatures = raw.features
  .filter((f) => ["USA", "CAN"].includes(f.properties.adm0_a3))
  .map((f) => ({ type: "Feature", id: f.properties.iso_3166_2, properties: { id: f.properties.iso_3166_2 }, geometry: f.geometry }));
const subBytes = await toTopo({ type: "FeatureCollection", features: subFeatures }, "na", 30, path.join(root, "public/geo/na-admin1.json"));
const R = 6371.0088;
for (const f of raw.features.filter((f) => ["USA", "CAN"].includes(f.properties.adm0_a3))) {
  const p = f.properties;
  const [lng, lat] = geoCentroid(f);
  const parent = p.adm0_a3;
  places.push({
    id: p.iso_3166_2,
    iso2: p.iso_3166_2,
    name: p.name,
    slug: slugify(`${p.name}-${parent === "USA" ? "us" : "ca"}`),
    kind: parent === "USA" ? "state" : "province",
    parent,
    continent: "North America",
    subregion: parent === "USA" ? "United States" : "Canada",
    lat: +lat.toFixed(3),
    lng: +lng.toFixed(3),
    area: Math.round(geoArea(f) * R * R),
    borders: [],
    rarity: 1,
  });
}

for (const p of places) p.onMap = p.kind === "state" || p.kind === "province" ? true : onMap.has(p.id);
places.sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(path.join(root, "src/data/places.json"), JSON.stringify(places));

const count = (k) => places.filter((p) => p.kind === k).length;
console.log(
  `places: ${count("country")} countries, ${count("territory")} territories, ${count("state")} states, ${count("province")} provinces`,
  `| dots: ${places.filter((p) => !p.onMap).map((p) => p.id).join(" ")}`,
  `| world.json ${(worldBytes / 1024).toFixed(0)}KB, na-admin1.json ${(subBytes / 1024).toFixed(0)}KB`,
);
const missing = places.filter((p) => p.kind === "country" && !p.dish).map((p) => p.id);
if (missing.length) console.warn(`countries without extras: ${missing.join(" ")}`);
