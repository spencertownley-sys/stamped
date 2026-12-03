# Technical design

How Stamped is built. For what it does, see the [PRD](prd.md); for where the data comes from, see [data sources](data-sources.md).

## Summary

Stamped is a client-first Next.js 16 App Router app with Cache Components turned on (`cacheComponents: true` in `next.config.ts`). Almost every page is prerendered as a static shell; the interactive part runs in the browser against a zustand store persisted to `localStorage`. There is no server-side API of its own. Two optional services, Supabase (accounts and sync) and PostHog (analytics), are called straight from the browser and only when their environment variables are set.

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.4.6 (App Router, Turbopack, Cache Components, `partialPrefetching`), React 19.3 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4.3 via `@tailwindcss/turbopack`, design tokens as CSS variables in `src/app/globals.css` |
| State | zustand 5 with the `persist` middleware |
| Maps | d3-geo (projections and paths), d3-zoom and d3-selection (pan and zoom), topojson-client |
| Share links | lz-string |
| Accounts and sync (optional) | Supabase Auth (email magic link, PKCE) and Postgres via `@supabase/supabase-js` |
| Analytics (optional) | posthog-js |
| Hosting | Vercel |
| Tests | Vitest (unit), Playwright (end to end) |

## Architecture

```mermaid
flowchart LR
  subgraph Build["Build time"]
    BD["scripts/build-data.mjs<br/>(npm run data)"] --> PJ["src/data/places.json"]
    BD --> GEO["public/geo/world.json<br/>public/geo/na-admin1.json"]
    NB["next build"] --> PAGES["Prerendered shells<br/>+ 249 /countries/[slug] pages<br/>+ sitemap, robots, manifest"]
    PJ --> NB
  end

  subgraph Browser
    SW["Service worker<br/>public/sw.js"]
    SHELL["AppShell<br/>header, nav, PlaceSheet, ShareDialog"]
    VIEWS["Route components<br/>src/components/*"]
    STORE[("zustand store<br/>localStorage 'stamped:v1'")]
    LIB["stats.ts, geo.ts, places.ts"]
    MAP["WorldMap (SVG)<br/>Globe and share image (canvas)"]
    SHARE["share.ts<br/>lz-string in URL fragment"]
    SHELL --> VIEWS
    VIEWS <--> STORE
    VIEWS --> LIB
    VIEWS --> MAP
    MAP -->|"useGeo fetch"| GEO
    VIEWS --> SHARE
  end

  VERCEL["Vercel CDN"] --> SW --> SHELL
  PAGES --> VERCEL
  STORE <-->|"sync.ts pull / push<br/>only if Supabase env set"| SUPA[("Supabase<br/>Auth + Postgres")]
  VIEWS -->|"track()<br/>production host or key set"| PH[("PostHog")]
```

### Request flow

1. Vercel serves a prerendered HTML shell for the route. Components that read the store render an empty or neutral state on the server (see [prerender constraints](#prerender-constraints)).
2. In the browser, zustand rehydrates from `localStorage`; `useHydrated()` flips to `true` and the views re-render with the person's data.
3. Map outlines are fetched from `/geo/*.json` the first time a map needs them and cached in memory for the session (and by the service worker across sessions).
4. Every change goes through a store action, which updates `updatedAt` and is persisted immediately. If the person is signed in, a debounced push sends the whole record to Supabase.

## Source layout

| Path | Contents |
| --- | --- |
| `src/app/` | Routes (`page.tsx` per route), `layout.tsx`, `globals.css`, `manifest.ts`, `robots.ts`, `sitemap.ts`, `not-found.tsx` |
| `src/components/` | One client component per view (for example `MapHome`, `PlaceList`, `SwipeDeck`, `Globe`), shared pieces (`WorldMap`, `PlaceSheet`, `ShareDialog`, `Stamp`, `Silhouette`, `ui.tsx`) and `AppShell` |
| `src/lib/types.ts` | Data model |
| `src/lib/store.ts` | Persisted zustand store and actions |
| `src/lib/places.ts` | Place catalogue loaded from `src/data/places.json`, lookups and constants |
| `src/lib/stats.ts` | Pure functions for every number and list shown (tested in `stats.test.ts`) |
| `src/lib/geo.ts` | Great-circle distance, antipode, formatting |
| `src/lib/hooks.ts` | `useHydrated`, `useToday`, `useHash`, `useGeo`, `useMediaQuery`, `useReducedMotion`, `useDialog` (modal focus handling), UI store (`useUi`), `fixWinding` |
| `src/lib/share.ts` | Share link payload, encode and decode |
| `src/lib/shareImage.ts` | Canvas renderer for the share image |
| `src/lib/sync.ts` | Optional Supabase client, auth, sync and profiles |
| `src/lib/analytics.ts` | Optional PostHog set-up and `track()` |
| `src/lib/site.ts` | `SITE_URL` and `REPO_URL` |
| `src/data/places.json` | Generated place catalogue (313 places) |
| `public/geo/` | Generated TopoJSON outlines |
| `public/sw.js` | Service worker |
| `scripts/` | `build-data.mjs` (catalogue and outlines), `make-icons.cjs` (PNG icons and Open Graph image) |
| `supabase/migrations/` | Database schema for optional accounts |
| `data-src/` | Inputs to `build-data.mjs` that are not npm packages |
| `e2e/` | Playwright tests |

## Data model

Defined in `src/lib/types.ts`.

### Place (read-only catalogue)

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | ISO 3166-1 alpha-3 for countries and territories (`FRA`, `GRL`; Kosovo is `UNK`); ISO 3166-2 for states and provinces (`US-CA`, `CA-QC`) |
| `iso2` | string | ISO alpha-2 (or the ISO 3166-2 code for states and provinces) |
| `name`, `official?` | string | Common and official name |
| `slug` | string | URL slug, unique across all places; states and provinces end in `-us` or `-ca` |
| `kind` | `"country" \| "territory" \| "state" \| "province"` | |
| `parent?` | string | Sovereign country id for dependent territories, states and provinces |
| `continent` | `Continent` | Africa, Antarctica, Asia, Europe, North America, Oceania, South America |
| `subregion` | string | |
| `capital?` | string | |
| `lat`, `lng` | number | Representative point (states and provinces: shape centroid) |
| `area` | number | km² |
| `flag?` | string | Emoji flag |
| `borders` | string[] | Neighbouring ids |
| `landlocked?`, `languages?`, `currency?` | | Up to three languages; first currency name |
| `rarity` | 1 to 5 | 1 = very popular, 5 = very rarely visited |
| `dish?`, `dishNote?`, `bestMonths?`, `fact?` | | Countries only |
| `onMap` | boolean | `false` when the place has no outline in the map data and must be drawn as a dot |

### AppData (the person's record, persisted)

```ts
interface AppData {
  version: 1;
  entries: Record<string, Entry>;   // keyed by place id
  dishes: Record<string, boolean>;  // dishes tried for places without an entry
  trips: Trip[];
  settings: Settings;
  quiz: { best: number; correct: number };
  updatedAt: number;                // epoch ms of the last change
}

interface Entry {
  s: "visited" | "want" | "lived";  // visited and lived both count as "been"
  y?: number;   // year of first visit (or planned year for want)
  v?: number;   // number of visits
  n?: string;   // short note (UI limit 280 characters)
  r?: number;   // star rating 1-5
  d?: boolean;  // tried the signature dish
  t: number;    // last change, epoch ms
}

interface Trip { id: string; name: string; start?: string; end?: string; stops: string[]; note?: string } // dates yyyy-mm-dd
interface Settings { name?: string; home?: string; showTerritories: boolean; showSubnational: boolean; quickTap: boolean; goal?: { count: number; year: number } }
```

Entry keys are single letters to keep `localStorage`, share links and the database row small. Do not rename them without a migration.

## State: the store

`src/lib/store.ts` creates one zustand store with the `persist` middleware:

- Storage key: `stamped:v1` in `localStorage` (via `createJSONStorage`). Only the `AppData` fields are persisted (`partialize`).
- Defaults (`emptyData()`): no entries, `showTerritories: true`, `showSubnational: false`, `quickTap: false`, `updatedAt: 0`.

| Action | Behaviour |
| --- | --- |
| `setStatus(id, s \| null)` | Sets or clears a status, and fires the analytics event `mark` with `{ status }` when setting one. Setting a US state or Canadian province to visited or lived also marks its parent country visited unless the parent is already visited or lived. Every marking surface (map, quick tap, scratch-off, list, sheet, globe, swipe, country page) goes through this action. |
| `cycle(id)` | none, visited, want, lived, none (quick tap) |
| `markVisited(id)` | Sets visited unless already visited or lived (scratch-off) |
| `updateEntry(id, patch)` | Merges year, visits, note, rating or dish flag into an entry (creates a visited entry if none exists) |
| `toggleDish(id)` | Flips `entry.d` if the place has an entry, otherwise flips `dishes[id]` |
| `setSettings(patch)` | Merges settings |
| `saveTrip(trip)` | Adds or replaces a trip, marks each stop visited (keeps lived) and sets its year to the earlier of the existing year and the trip's start year. A stop that is a US state or Canadian province also marks the USA or Canada visited, as `setStatus` does. Does not fire `mark` (the `trip_saved` event covers it). |
| `deleteTrip(id)` | Removes a trip (entries are left as they are) |
| `recordQuiz(score, correct)` | Keeps the best round and adds to total correct |
| `replaceAll(data)` | Replaces the whole record (import, sync pull), filling missing settings with defaults |
| `reset()` | Clears everything and sets `updatedAt` to now |

Every action sets `updatedAt`, which drives sync. UI-only state (which place's sheet is open, whether the share dialog is open) lives in a separate, non-persisted store, `useUi` in `src/lib/hooks.ts`.

`settings.showTerritories` (default on) controls whether the territory count is shown: when off, territories are hidden on the home map, the territory figure is dropped from the home headline and the stats key figures, and the list hides its Territories and islands tab (unless that tab is the one open). Territories are still stored and still count in land area, rarity and badges.

## Dialogs

`useDialog(ref, open, onClose)` in `src/lib/hooks.ts` gives the detail sheet (`PlaceSheet`) and the share dialog (`ShareDialog`) the same modal behaviour: on open it remembers the focused element and focuses the dialog; Tab and Shift+Tab wrap between the first and last visible focusable elements inside it; Escape calls `onClose`; on close focus returns to the remembered element. The More menu in `AppShell` closes on Escape.

## Stats module

`src/lib/stats.ts` holds pure functions over `entries` (or the whole `AppData`). Views never compute numbers themselves.

| Function | Returns |
| --- | --- |
| `totals(entries)` | Countries, territories, states, provinces been; want; lived; `pct` = countries / 195 x 100 |
| `byContinent(entries)` | Been and total per continent over the 195 countries; Antarctica uses its 5 territories |
| `landArea(entries)` | km² of been countries and territories and % of 148,940,000 km² |
| `rarity(entries)` | Score (points 1, 2, 4, 8, 16 for bands 1 to 5), rarest place, average band |
| `farthest(entries, home)` | Been place (countries, territories, states, provinces) farthest from the home country |
| `antipodeInfo(entries, home)` | Antipode point, nearest place to it, closest been place, `reached` if within 2,000 km |
| `suggestions(entries, month, limit)` | Ranked unvisited countries with reasons (neighbours +3 each up to 3, want +4, 5 or fewer left in a started continent +4 else a share of continent progress, good month +1); popular rarity-1 countries for new users |
| `microstateProgress(entries)` | Progress in each `MICROSTATES` group |
| `badges(data)` | Badge list with `earned` and `progress` |
| `dishesTried(data)` | Countries whose dish is ticked |
| `goalPace(data, today)` | Have, left, needed per year, done |
| `byYear(entries)` | Been countries and territories grouped by first-visit year, unknown last |
| `yearInReview(data, year)` | Places, new countries, countries before, trips, continents, farthest, rarest, top rated |
| `yearsWithVisits(entries)` | Years that have first visits |

Distances use the haversine formula on a sphere of radius 6,371.0088 km (`src/lib/geo.ts`), between place representative points.

## Map rendering

All maps use d3-geo on outlines loaded by `useGeo(name)` from `public/geo/world.json` and `public/geo/na-admin1.json` (TopoJSON, converted to GeoJSON with topojson-client). Each load runs `fixWinding` on every polygon: if d3's spherical area of a polygon is more than a hemisphere (`> 2π` steradians), its rings are reversed. This fixes simplified shapes whose ring order would otherwise make d3 fill the whole globe except the country. A unit test checks every shape in both files.

| Surface | Technique | Projection |
| --- | --- | --- |
| `WorldMap` (home, shared view, compare, timeline, trips, quiz) | SVG, one `<path>` per feature, React-rendered; d3-zoom applies a transform to a `<g>` | `geoNaturalEarth1`, fitted to the sphere; height 0.52 x width (0.7 under 600 px wide) |
| `Globe` | Canvas 2D, redrawn every animation frame; colours read from CSS variables | `geoOrthographic`, clip angle 90° |
| Share image | Off-screen canvas, fixed light palette | `geoNaturalEarth1` |
| `Silhouette` (swipe cards, country pages) | SVG of one place | `geoAzimuthalEqualArea` centred on the place; a small orthographic locator globe for places too small to draw |

Details of `WorldMap`:

- Fills come from a `fill(id)` function. `statusFill` maps visited to `var(--visited)`, lived to `var(--lived)`, want to `url(#hatch-want)` (diagonal blue stripes over land) and none to `var(--land)`.
- When US states and Canadian provinces are on, the USA and Canada outlines are hidden and the 64 admin-1 shapes are drawn instead.
- Dots: a place gets a dot if it has no outline (`onMap: false`) or if its outline's bounding box is under 10 px at the current size. Unmarked dots are hidden below 2.5x zoom. Dot radius is `max(1.4, 3.6 / √k)` for zoom `k`.
- Pan and zoom: scale 1x to 24x, translate limited to the map; buttons zoom by 1.6x or reset. Turning on scratch-off disables zoom so drags scratch instead; scratching uses `document.elementFromPoint` to find the place under the pointer.
- `focusId` zooms to a place (up to 8x), used by search and the quiz.
- Each shape has a `<title>` with the place name (shown on hover). Shapes are not focusable; keyboard users reach places through the search combobox, the list or the swipe deck.

Some places have more than one feature with the same id (Somalia and Somaliland, Cyprus and Northern Cyprus) because the outlines are not dissolved. React keys include the feature index.

## Share links

`src/lib/share.ts`:

- Payload: `{ n?: name, h?: home id, v: visited ids, w: want ids, l: lived ids }`. Notes, ratings, years, visits, dishes, trips and settings are never included.
- Encoded with `lz-string` `compressToEncodedURIComponent(JSON.stringify(payload))` and placed in the URL fragment: `<origin>/p#<code>`. Browsers do not send the fragment to the server, so the server never sees the data.
- `decode()` accepts a bare code or a full URL, drops unknown ids and non-strings, cuts the name to 40 characters, and returns `null` for anything that does not decode.
- `payloadEntries()` turns a payload back into entries; if an id appears in more than one list, lived wins over visited, which wins over want.
- `/p` reads the fragment with `useHash()` and renders `SharedView`. `/compare#<code>` opens the comparison directly; the compare form also accepts a pasted link or code.

## Optional accounts and sync (Supabase)

`src/lib/sync.ts`. `syncEnabled` is true only when both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set at build time. When false, no Supabase client is created and the account UI explains that sign-in is not switched on.

- Auth: `signInWithOtp` sends an email magic link with `emailRedirectTo: <origin>/settings`. The client uses the PKCE flow, persists the session and detects it in the URL on return.
- Schema (`supabase/migrations/20261130000000_init.sql`):
  - `profiles(id → auth.users, username unique ^[a-z0-9_]{3,24}$, display_name ≤ 40 chars, is_public default false, created_at)`
  - `travel_data(user_id → auth.users, data jsonb, updated_at)`, with a size check of under 512,000 bytes
  - Row-level security on both tables: each authenticated user can select, insert, update and delete only their own rows.
  - `public_travel_record(p_username)`: a `security definer` function, executable by `anon` and `authenticated`, that returns the username, display name and a stripped record (`version` and each entry's status `s` with `t: 0`) for public profiles only.
- Sync (`useAutoSync`, mounted by the header's sync badge): when a user is signed in, `pull()` once, then subscribe to the store and `push()` 1.5 s after the last change.
- Merge rule (`pull`): the newer copy wins as a whole, by `updatedAt`.
  - If there is no remote record, or the local copy is newer and has at least one entry, push local.
  - Otherwise, if the remote copy is newer, replace local with it.
  - Otherwise do nothing.
  - This means that on first sign-in local guest data is kept if the account is empty. There is no per-entry merge: edits made on two devices between syncs resolve to whichever device saved last.
- Profiles: `getProfile`, `saveProfile` (a duplicate username returns "That username is taken."), `publicProfile(username)` via the RPC.
- Deletion: `deleteAccountData(userId)` deletes the user's `travel_data` and `profiles` rows. The "Delete account data" button in Settings calls it and then signs out; the copy in the browser is left alone. The Supabase Auth user (email) is not deleted from the client; that needs the project owner (see [privacy and terms](privacy-and-terms.md)).

## Analytics

`src/lib/analytics.ts`. `initAnalytics()` runs once from `AppShell`. It picks a key with `analyticsKey(host)`: `NEXT_PUBLIC_POSTHOG_KEY` if set, otherwise the built-in key of the production PostHog project, but only on `stamped-murex.vercel.app`. It does nothing without a key or when `navigator.doNotTrack` is `"1"`. PostHog options: `persistence: "memory"`, `person_profiles: "never"`, `disable_session_recording: true`, `disable_surveys: true`, `autocapture: false`, `capture_pageview: "history_change"`, `capture_pageleave: false`, `ip: false`, `respect_dnt: true`, `before_send: sanitizeEvent`. `sanitizeEvent` rewrites every URL-like property (`$current_url`, `$pathname`, `$referrer`, initial and previous page URLs) to drop the `#` fragment (share links carry a name, home country and country lists there), replace `/u/<name>` with `/u/[username]`, and remove sign-in `code`/`token` query parameters. Host defaults to `https://us.i.posthog.com`.

`track(event, props)` is a no-op until initialised. Events in the code:

| Event | Properties | Fired from |
| --- | --- | --- |
| `mark` | `status: "visited" \| "want" \| "lived"` | The store's `setStatus`, so every way of setting a status (not clearing one) |
| `share_link_copied` | | Share dialog Copy |
| `share_image` | `method: "download" \| "native"`, `format` | Share dialog |
| `compare` | `source: "link" \| "profile"` | Compare form |
| `trip_saved` | `stops` | Trip journal |
| `quiz_done` | `mode`, `score` | Quiz |
| `data_export` | | Settings, Export my data |

Plus automatic page views on client-side navigation. No event includes country lists, notes or names.

## Service worker and PWA

- `src/app/manifest.ts` produces the web app manifest (standalone display, `#5b1a24` theme colour, 192, 512 and maskable 512 icons, shortcuts to `/list`, `/swipe`, `/stats`).
- `public/sw.js` is registered by `AppShell` in production builds only.
  - Cache name `stamped-v1`. On install it precaches `/`, `/list`, `/swipe`, `/globe`, `/passport`, `/stats`, `/geo/world.json`, `/geo/na-admin1.json` and `/icon.svg`, then skips waiting. On activate it deletes other caches and claims clients.
  - Same-origin GET requests under `/_next/static/`, `/geo/` and `/icons/` are served cache-first and cached on first fetch.
  - Navigations are network-first; successful responses are cached; offline, it serves the cached page or falls back to `/`.
  - Everything else goes to the network.
- Because `/geo/*.json` is cache-first and not content-hashed, change the `VERSION` constant in `public/sw.js` whenever the map data changes, or returning visitors keep the old outlines.

## SEO and static generation

- `src/app/countries/[slug]/page.tsx` uses `generateStaticParams()` over the 195 countries and 54 territories, so 249 guide pages are prerendered at build. States and provinces have no guide page (their slugs return 404). Each page has `generateMetadata` (title, description from the fact, best months and dish, canonical URL) and a schema.org JSON-LD block (`Country` or `Place`, with coordinates and continent).
- `/countries` is a static index with counts per continent.
- `sitemap.ts` lists 10 main pages plus the 249 guides; `robots.ts` disallows `/p`, `/settings` and `/u/`. `/p` and `/settings` also set `robots: { index: false }`.
- `layout.tsx` sets `metadataBase` from `SITE_URL`, the title template `%s · Stamped`, Open Graph image `/og.png` and theme colours for light and dark.
- `SITE_URL` is `NEXT_PUBLIC_SITE_URL`, else `https://$VERCEL_PROJECT_PRODUCTION_URL`, else `http://localhost:3000`.

## Prerender constraints

Cache Components prerenders every route at build. Anything that depends on the browser, the person's data or the current time must not run during prerender, or it would be baked into the HTML (or fail the build).

| Constraint | How the code handles it |
| --- | --- |
| The store is empty on the server and fills on hydration | `useHydrated()` (a `useSyncExternalStore` over zustand's `persist.hasHydrated`) returns `false` on the server and until rehydration. Views treat data as empty until it is `true` (for example the header counter shows "–"). |
| The current date must not be the build date | `useToday()` returns `null` on the server and a cached `new Date()` on the client. Stats, suggestions, best-time-to-go and the goal form wait for it. |
| `usePathname()` is request-time data | In `AppShell`, the active-link versions of both navs are wrapped in `<Suspense>` with a fallback that renders the same links without highlighting. |
| `useParams()` on `/u/[username]` | The page wraps `PublicProfile` in `<Suspense>`. |
| The URL fragment only exists in the browser | `useHash()` returns `null` on the server; `/p` shows "Opening the map…" until the client reads it. |
| Browser APIs (`window`, `localStorage`, `matchMedia`, `ResizeObserver`, canvas) | Only used inside effects, event handlers or `useSyncExternalStore` client snapshots. |

When adding a component that reads the store, the date, the path, params or the hash, follow the same patterns.

## Security and privacy notes

- Guests send no personal data to any server. Share links keep data in the fragment.
- The Supabase publishable key is public by design; access control is row-level security plus the narrow `security definer` function.
- JSON-LD is serialised with `<` escaped to prevent script injection.
- PostHog project keys are public by design. Events never include lists, notes or names.
