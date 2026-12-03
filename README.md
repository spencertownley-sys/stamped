# Stamped

Count the countries you've been to. Tap a map, tick a list, swipe through cards or spin a globe, and watch your passport fill with stamps. Free, no sign-up, and your map stays on your device.

Live: https://stamped-murex.vercel.app

## What it does

- **One fair count.** 195 countries: the 193 UN members plus Vatican City and Palestine. 54 territories and islands (Greenland, Puerto Rico, Hong Kong, Taiwan, Kosovo…) are counted separately. Optionally count the 50 US states plus DC and Canada's 13 provinces and territories.
- **Five ways to mark.** Clickable world map (with quick tap and a scratch-off mode), searchable checklist by continent, swipe deck, and a 3D globe. Logging a trip marks its stops too.
- **Three statuses.** Visited, Want to go, Lived there. Visited and lived both count.
- **Details.** Year of first visit, number of visits, a short note and a star rating for each place.
- **Stats.** Total and % of the world, progress per continent, % of Earth's land covered, a rarity score, badges and milestones, a personal goal, farthest from home and your antipode.
- **Fun extras.** Passport stamp book, timeline replay, year in review, next-country suggestions, island and microstate collector, food passport, flag and map quiz, trip journal and best time to go.
- **Sharing.** A share image (post or story size), a share link that carries your map in the URL fragment, and a side-by-side compare with a friend.
- **Country guides.** 249 static pages with facts, best months, a signature dish and neighbours.
- **Works everywhere.** Installable PWA that works offline, full keyboard and screen-reader routes, light and dark themes.
- **Privacy-friendly analytics** (PostHog) on the production site: anonymous, cookie-free, no profiles or replays.
- **Optional accounts** (Supabase): email sign-in to sync across devices and share a public profile. Guests never need one.

## Quick start

Requires Node.js 22 (as used in CI).

```bash
npm install
npm run dev
```

Open http://localhost:3000. No environment variables are needed.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Production build (prerenders all pages, including 249 country guides) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests (Playwright, desktop and phone) against a production build on port 3200; run `npm run build` first |
| `npm run data` | Rebuild `src/data/places.json` and `public/geo/*.json` from the source datasets |

`node scripts/make-icons.cjs` regenerates the PNG icons and `public/og.png` (needs Playwright's Chromium).

## Environment variables

All optional. See `.env.example` and [docs/deployment.md](docs/deployment.md).

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata and the sitemap (defaults to the Vercel production URL) |
| `NEXT_PUBLIC_PRODUCTION_HOST` | Host name(s), comma-separated, where the built-in Supabase and PostHog projects switch on (defaults to `stamped-murex.vercel.app`). When moving to a custom domain, set it to both hosts, for example `stamped-murex.vercel.app,example.com`, and set `NEXT_PUBLIC_SITE_URL` to the new origin |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Turn on sign-in, sync and public profiles (apply `supabase/migrations` first) |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Override the analytics project (the production site has a built-in key; host defaults to `https://us.i.posthog.com`) |

## Project structure

```
src/
  app/             Routes (one folder per page), layout, globals.css, manifest, sitemap, robots
  components/      Client components for each view, plus WorldMap, Globe, PlaceSheet, ShareDialog, Stamp
  data/places.json Generated catalogue of 313 places
  lib/             types, store (zustand, localStorage "stamped:v1"), places, stats, geo,
                   share links, share image, sync (Supabase), analytics (PostHog), hooks
public/
  geo/             Generated map outlines (TopoJSON)
  icons/, og.png   Generated icons and Open Graph image
  sw.js            Service worker
scripts/           build-data.mjs (data), make-icons.cjs (icons)
data-src/          Inputs for build-data: country extras, Natural Earth admin-1 shapes
supabase/          Database migration for optional accounts
e2e/               Playwright tests
docs/              Project documentation
```

## Documentation

| Document | Contents |
| --- | --- |
| [Product requirements](docs/prd.md) | Problem, users, goals, metrics, features with acceptance criteria, release scope |
| [Technical design](docs/technical-design.md) | Architecture, data model, store, stats, maps, share links, sync, analytics, service worker, SEO |
| [Data sources](docs/data-sources.md) | Datasets, licences, how the data is built, counts, regenerating |
| [Design system](docs/design-system.md) | Colour tokens, type, components, map colours, motion |
| [Information architecture](docs/information-architecture.md) | Routes, navigation, key user flows |
| [Accessibility](docs/accessibility.md) | WCAG 2.1 AA checklist, known gaps, manual checks |
| [Test plan](docs/test-plan.md) | Unit and end-to-end tests, manual checklist, acceptance mapping |
| [Deployment](docs/deployment.md) | Vercel, environment variables, enabling Supabase and PostHog, CI, rollback |
| [Privacy and terms](docs/privacy-and-terms.md) | Data handling summary and the draft legal pages |
| [Roadmap](docs/roadmap.md) | MVP, v1.1 and later ideas |
| [Decision log](docs/decision-log.md) | Product and implementation decisions |
| [Contributing](CONTRIBUTING.md) | Setup, checks, code style |
| [Changelog](CHANGELOG.md) | Release history |

## Data and credits

- Country outlines: [Natural Earth](https://www.naturalearthdata.com/) (public domain), via [world-atlas](https://github.com/topojson/world-atlas). US state and Canadian province outlines: Natural Earth admin-1 (public domain).
- Country names, codes, capitals, areas and borders: the [world-countries](https://github.com/mledoze/countries) dataset by Mohammed Le Doze, under the Open Database License (ODbL 1.0).
- Rarity, best months, dishes and facts were compiled for Stamped and are approximate.

Details in [docs/data-sources.md](docs/data-sources.md).

## Licence

- Code: [MIT](LICENSE) © 2026 Stamped contributors.
- Place data: `src/data/places.json` is a database derived from world-countries and is licensed under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Map outlines in `public/geo/`: Natural Earth, public domain.
