# Data sources

Every dataset Stamped uses, its licence, and how `scripts/build-data.mjs` turns them into the files the app loads.

## Datasets

| Dataset | Version used | Licence | Used for | Where it comes from |
| --- | --- | --- | --- | --- |
| [world-countries](https://github.com/mledoze/countries) (npm `world-countries`) | 5.1.0 | Open Database License (ODbL) 1.0. Flags are not covered by the ODbL. | Names, official names, ISO codes, UN membership, region and subregion, capital, coordinates, area, borders, landlocked, languages, currency, emoji flag | `node_modules/world-countries/countries.json` |
| [Natural Earth](https://www.naturalearthdata.com/) 1:50m Admin 0 countries, via [world-atlas](https://github.com/topojson/world-atlas) (npm `world-atlas`) | world-atlas 2.0.2 (Natural Earth 4.1.0) | Natural Earth: public domain. world-atlas packaging: ISC. | Country and territory outlines | `node_modules/world-atlas/countries-50m.json` |
| Natural Earth 1:50m Admin 1 states and provinces (`ne_50m_admin_1_states_provinces`) | As committed | Public domain | US state and Canadian province outlines, names, ISO 3166-2 codes; their centroid and area are computed from the shapes | `data-src/ne_50m_admin1_raw.geojson` (committed GeoJSON) |
| Stamped country extras | Compiled 2026-11 for this project | Part of this repository (MIT) | Rarity band for every country and territory; signature dish and note, best months and a fact for every country | `data-src/country-extras.json` (249 entries) |

### Licences at a glance

| What | Licence |
| --- | --- |
| Stamped's code (everything in this repository not listed below) | MIT (`LICENSE`) |
| `data-src/country-extras.json` (compiled for Stamped) | MIT, with the code |
| `src/data/places.json` (the generated place catalogue) | ODbL 1.0, as a database derived from world-countries |
| `public/geo/*.json` and `data-src/ne_50m_admin1_raw.geojson` (Natural Earth outlines) | Public domain |
| Emoji flags in the place data | Not covered by the ODbL (see the world-countries README) |

### Licence note on world-countries

The world-countries package is licensed under the ODbL 1.0 (see its `LICENSE` and `package.json`). Because `src/data/places.json` is built from it, the place catalogue is a derived database under the same licence: anyone reusing it must keep the attribution and share any adapted database under the ODbL. The About page (`src/app/about/page.tsx`) credits "the world-countries dataset by Mohammed Le Doze, under the Open Database License (ODbL 1.0)" and states that Stamped's place list is a derived database under the same licence; the header comment in `scripts/build-data.mjs` says the same. Keep both in place if the data pipeline changes.

### Accuracy of the compiled extras

Rarity bands, best months, signature dishes and facts in `data-src/country-extras.json` were compiled for Stamped and are approximate guidance (see [decision D-06](decision-log.md)). Rarity bands are based on approximate yearly international arrivals before 2020. Best months reflect weather in each country's main travel regions; large countries vary a lot by region. The app labels them as approximate in the detail sheet, on country pages, on the About page and in the Terms.

| Rarity band | Label | Rarity score points | Countries in band |
| --- | --- | --- | --- |
| 1 | Very popular | 1 | 20 |
| 2 | Popular | 2 | 35 |
| 3 | Moderate | 4 | 66 |
| 4 | Rarely visited | 8 | 46 |
| 5 | Very rarely visited | 16 | 28 |

## What the build produces

`npm run data` runs `node scripts/build-data.mjs`, which writes three files:

| Output | Contents | Size (current) |
| --- | --- | --- |
| `src/data/places.json` | Array of 313 `Place` records (see [technical design](technical-design.md#data-model)), sorted by name | about 150 KB |
| `public/geo/world.json` | TopoJSON, object `world`, 239 features keyed by alpha-3 id | about 390 KB |
| `public/geo/na-admin1.json` | TopoJSON, object `na`, 64 features keyed by ISO 3166-2 code | about 80 KB |

### Counts

| Kind | Count | Rule |
| --- | --- | --- |
| Countries | 195 | `unMember` in world-countries (193) plus Vatican City (`VAT`) and Palestine (`PSE`) |
| Territories | 54 | Every other world-countries entry except United States Minor Outlying Islands (`UMI`, dropped as uninhabited). Includes dependent territories (with a `parent`), Antarctica, and Taiwan, Kosovo and Western Sahara (no `parent`, shown as "Territory or disputed region") |
| US states | 51 | 50 states plus the District of Columbia, from Natural Earth admin-1 (`adm0_a3 = USA`) |
| Canadian provinces and territories | 13 | Natural Earth admin-1 (`adm0_a3 = CAN`) |

Countries per continent: Africa 54, Asia 47, Europe 45, North America 23, Oceania 14, South America 12. Antarctica has no countries; its progress bar counts its 5 territories (Antarctica, Bouvet Island, French Southern and Antarctic Lands, Heard Island and McDonald Islands, South Georgia).

A unit test (`src/lib/stats.test.ts`, "catalogue") checks the 195, 51 and 13 counts, that Vatican City and Palestine are countries, that Taiwan is not, that Greenland's parent is Denmark, and that every country has a dish, best months and a fact.

## How `build-data.mjs` works

1. **Place catalogue from world-countries.** For each entry (except `UMI`):
   - `kind` is `country` if it is a UN member or in `EXTRA_SOVEREIGN` (`VAT`, `PSE`), otherwise `territory`.
   - Territories get a `parent` from the `PARENT` table in the script (for example `GRL → DNK`, `PRI → USA`, `HKG → CHN`).
   - Continent: the Americas are split into North America and South America by subregion; the Antarctic region becomes Antarctica; other regions map directly.
   - `slug` is the common name, accents removed, lower-cased and hyphenated.
   - Coordinates are rounded to 3 decimals, area to whole km²; up to three languages and the first currency name are kept.
   - Extras are merged from `data-src/country-extras.json`: countries get `rarity` (default 3), `dish`, `dishNote`, `bestMonths`, `fact`; territories get `rarity` (default 4).
2. **World outlines.** Reads Natural Earth 50m countries from world-atlas, converts to GeoJSON and tags each feature with its alpha-3 id by matching the numeric ISO code (`ccn3`). Three Natural Earth shapes have no ISO code and are mapped by name: Somaliland to `SOM`, N. Cyprus to `CYP`, Kosovo to `UNK`. Shapes are not dissolved (mapshaper dissolves on a plane and creates false edges across the antimeridian), so Somalia and Cyprus each have two features with the same id.
3. **Simplify.** Runs mapshaper: `-simplify 45% keep-shapes`, output TopoJSON with `quantization=1e5`, id field `id`. Writes `public/geo/world.json`.
4. **US states and Canadian provinces.** Filters `data-src/ne_50m_admin1_raw.geojson` to the USA and Canada, ids from `iso_3166_2`, simplifies at 30% with the same options and writes `public/geo/na-admin1.json`. Adds a `Place` for each, with centroid (`geoCentroid`), area from the spherical area of the shape (`geoArea` x 6,371.0088² km²), `rarity: 1` and slug `<name>-us` or `<name>-ca`.
5. **`onMap`.** States and provinces are always on the map; countries and territories are on the map if world-atlas has a shape for them.
6. **Write and report.** Sorts by name, writes `src/data/places.json`, and logs the counts, the ids drawn as dots, and the two TopoJSON sizes. It warns about any country missing extras.

Ring winding is not fixed in the build. Simplification can leave some polygons wound so that d3-geo reads them as covering more than a hemisphere; `fixWinding` in `src/lib/hooks.ts` corrects this when the files are loaded, and the "map geometry" unit test fails if any shape in either file would still be read that way.

## Places drawn as dots

These 13 places have no outline in Natural Earth 50m (`onMap: false`) and are always drawn as dots:

| Id | Place | Kind |
| --- | --- | --- |
| `TUV` | Tuvalu | Country |
| `BVT` | Bouvet Island | Territory |
| `BES` | Caribbean Netherlands | Territory |
| `CXR` | Christmas Island | Territory |
| `CCK` | Cocos (Keeling) Islands | Territory |
| `GUF` | French Guiana | Territory |
| `GIB` | Gibraltar | Territory |
| `GLP` | Guadeloupe | Territory |
| `MTQ` | Martinique | Territory |
| `MYT` | Mayotte | Territory |
| `REU` | Réunion | Territory |
| `SJM` | Svalbard and Jan Mayen | Territory |
| `TKL` | Tokelau | Territory |

French Guiana, Guadeloupe, Martinique, Mayotte and Réunion are drawn by Natural Earth as part of France's outline, and Svalbard as part of Norway's, so they get a dot of their own.

In addition, each map surface adds dots for places whose outline is too small to tap:

| Surface | Extra dots |
| --- | --- |
| `WorldMap` | Any country or territory whose outline's bounding box is under 10 px at the current map width (for example Vatican City, Monaco, San Marino, Liechtenstein, Malta and many small island states on a phone-width map). Territories only when "Show territories" is on. Unmarked dots appear at 2.5x zoom or more. |
| Globe | Marked places with no outline or with an area under 2,500 km² |
| Share image | Visited or lived places with no outline or with an area of 3,000 km² or less |

## Regenerating the data

```bash
npm run data      # rebuild places.json and public/geo/*.json
npm test          # catalogue counts, extras coverage and map geometry checks
```

Then:

1. Review the console output: counts should read 195 countries, 54 territories, 51 states and 13 provinces, and there should be no "countries without extras" warning.
2. Check the map visually (`npm run dev`, then `/`, `/globe`, and the home map with US states and Canadian provinces turned on).
3. If `public/geo/*.json` changed, bump `VERSION` in `public/sw.js` so returning visitors get the new outlines (they are cached cache-first).
4. Commit `src/data/places.json` and `public/geo/*.json` with the change that caused them.

To change rarity, dishes, best months or facts, edit `data-src/country-extras.json` (keyed by alpha-3 id) and rerun `npm run data`. To change which places are countries, edit `EXTRA_SOVEREIGN`, `PARENT`, `DROP` or `NAMED_GEOMS` in the script. Changing ids or slugs breaks saved records and links, so avoid it.

Upgrading `world-countries` or `world-atlas` can change names, slugs, borders or outlines. Rerun the tests and compare the counts before committing.
