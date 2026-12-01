# Test plan

How Stamped is tested: automated unit and end-to-end tests, a manual checklist for what automation does not cover, and how each PRD feature maps to tests.

## Summary

| Layer | Tool | Location | Command | Runs in CI |
| --- | --- | --- | --- | --- |
| Type check | TypeScript | whole repo | `npm run typecheck` | Yes |
| Lint | ESLint (`eslint-config-next` core web vitals + TypeScript) | whole repo | `npm run lint` | Yes |
| Unit | Vitest | `src/**/*.test.ts` (today `src/lib/stats.test.ts`) | `npm test` | Yes |
| Build | Next.js | | `npm run build` | Yes |
| End to end | Playwright, desktop and phone | `e2e/*.spec.ts` (today `e2e/smoke.spec.ts`) | `npm run build && npm run e2e` | Yes |
| Manual | People | This document | | No |

CI is `.github/workflows/ci.yml`: on pushes to `main` and on pull requests it runs `npm ci --legacy-peer-deps`, typecheck, lint, unit tests, build, installs Playwright Chromium and runs the e2e suite.

## How to run

```bash
npm install                 # .npmrc sets legacy-peer-deps
npm test                    # unit tests (Vitest)
npm run build && npm run e2e   # end-to-end tests against a production build
```

- `playwright.config.ts` starts `npx next start -p 3200` and tests against `http://localhost:3200`. It reuses a server already running on port 3200, so you can start one yourself.
- Playwright needs Chromium: `npx playwright install chromium`. To use a Chromium that is already installed instead, set `PW_CHROMIUM_PATH` to its executable; the config passes it as `launchOptions.executablePath` for both projects.
- Run the same suite against a deployed site with `E2E_BASE_URL=https://stamped-murex.vercel.app npm run e2e` (no local server is started). It passed against production on 2026-12-01, along with an offline check: after one visit, the home map and checklist load with the network off.
- Run one project with `npm run e2e -- --project=phone`, or one test with `npm run e2e -- -g "swipe"`.
- The e2e suite runs against a production build because the service worker, prerendering and static country pages only behave as in production there.

## Unit tests (Vitest)

`vitest.config.mts` resolves the `@/` alias and includes `src/**/*.test.ts`. All 16 tests are in `src/lib/stats.test.ts`.

| Group | Test | What it proves |
| --- | --- | --- |
| catalogue | has 195 countries: 193 UN members plus Vatican City and Palestine | `COUNTRY_TOTAL` is 195; VAT and PSE are countries; Taiwan is not |
| | tracks territories, 50 states + DC and 13 Canadian provinces separately | Greenland's parent is Denmark; 51 US states; 13 provinces |
| | gives every country the extras used by the food passport and best-time features | Every country has a dish, best months and a fact |
| stats | counts visited and lived as been, keeps territories and states separate | `totals` counts and the percentage of 195 |
| | computes continent progress | `byContinent` for Europe |
| | sums land area of countries and territories | `landArea` includes territories (Greenland) |
| | scores rarity higher for rarely visited places | Tuvalu outscores France |
| | finds the farthest place from home | From the UK, Australia beats Canada |
| | suggests neighbours of visited countries | Belgium is suggested after France |
| | finds the antipode of home | Spain's antipode is nearest New Zealand |
| | groups by first-visit year with unknown years last | `byYear` ordering |
| | awards milestone badges | 1-country badge earned, 10 not |
| | works out goal pace | Left to go and per-year pace |
| geo | measures distance | Haversine London to Paris; antipode of a point |
| share links | round-trips and drops unknown ids | `toPayload`, `encode`, `decode`, `payloadEntries`; garbage returns `null` |
| map geometry | has no shape that d3 would read as covering more than a hemisphere | Every feature in `public/geo/world.json` and `public/geo/na-admin1.json`, after `fixWinding`, has spherical area under 2π |

Not unit-tested today: the store actions (`src/lib/store.ts`), sync merge logic (`src/lib/sync.ts`), `suggestions` scoring details, `yearInReview`, the share image renderer.

## End-to-end tests (Playwright)

Five scenarios, each run in two projects: `desktop` (Desktop Chrome) and `phone` (Pixel 7). That is 10 test runs.

| # | Scenario | Steps and assertions |
| --- | --- | --- |
| 1 | Marks a country from the list and the count updates everywhere | On `/list`, press "Visited: France". The header counter link reads "1 of 195 countries visited". On `/` the `h1` contains "1 of 195 countries". On `/passport` a France stamp button is visible. |
| 2 | Search opens the detail sheet and saves a year and rating | On `/`, type "Japan" in the combobox and press Enter. The dialog named "Japan" opens. Press Visited, enter 2019 as "First visit (year)", choose "4 stars", press Escape. On `/timeline`, "1 countries by 2019" is visible. |
| 3 | Swipe deck responds to the keyboard | On `/swipe`, note the card's label, press the Right arrow. The card changes and the counter reads 1 of 195. |
| 4 | Share links round-trip into compare | On `/list`, mark Peru. Open the Share dialog (header Share button on desktop; More, then Share my map, on phone). The share link contains `/p#`. Opening it shows "1 of 195 countries". |
| 5 | Country guide pages are server-rendered for search engines | `GET /countries/iceland` returns 200, and the HTML contains "Best time to visit Iceland" and `"@type":"Country"`. |

Each test starts with a fresh browser context, so `localStorage` is empty.

## Manual checklist

Run before a release and after changes to the areas listed. Use a phone (or a 390px-wide window) and a desktop browser, in both light and dark mode.

### Core marking

- [ ] First load shows "Where have you been?" and no errors in the console.
- [ ] Map: click a country, set each status, check colours (red, green, blue stripes) and the legend.
- [ ] Quick tap cycles none, Visited, Want to go, Lived, none.
- [ ] Scratch-off: dragging marks places; Lived places stay Lived; zoom is disabled until scratch-off is off.
- [ ] Zoom in to 2.5x or more: small islands appear as dots and are clickable.
- [ ] US states and Canadian provinces toggle: the map swaps the USA and Canada for states and provinces; marking California also marks the USA.
- [ ] "Show territories" off in Settings: territories disappear from the home map, the home headline and the stats figures, and the list's Territories and islands tab is hidden.
- [ ] List: all four tabs, search by capital (for example "Lima"), each filter.
- [ ] Swipe: drag in all three directions on a touch device; buttons; keys (arrows, L, Z); deck change; finished state.
- [ ] Globe: drag, wheel and button zoom, Spin, tap a small island, search turns the globe.
- [ ] Reload: everything persists. Open a private window: data is not there.

### Speed target (PRD metric)

- [ ] With a stopwatch, mark 20 countries from `/list` (Countries tab, Been buttons) in under 60 seconds on a phone.
- [ ] Repeat with the swipe deck ("Most visited first").

### Details and collections

- [ ] Detail sheet: year, visits, rating, note save immediately and survive reload; planned year shows for want-to-go.
- [ ] Stamp "thud" plays, and does not play with reduced motion turned on in the OS.
- [ ] Passport pages and spreads; stats figures; badges progress; goal set, update, clear.
- [ ] Home country: farthest and antipode appear on `/stats`.
- [ ] Timeline play and slider; Year in review cards for a year with data.
- [ ] Trip: create with dates and stops, reorder, validation messages, save marks stops (a state stop also marks the USA); edit; delete with confirmation.
- [ ] Food passport ticks sync with the detail sheet checkbox.
- [ ] Quiz: both modes, keys 1 to 4 and Enter; best round persists.
- [ ] Best time to go: month change; bucket-list sections.

### Sharing

- [ ] Share image: both sizes render, download works, native share works on a phone.
- [ ] Share link opens in another browser with the same counts; notes and years are absent.
- [ ] A truncated link shows "This share link didn't open".
- [ ] Compare: from a link, from `/compare#code`, and by pasting; "only them" is blue stripes on the map and blue in the list and count, "both" violet, "only you" red.

### Data

- [ ] Export, then Clear my map (with confirmation), then Import: the map comes back.
- [ ] Importing an unrelated JSON file shows "That file isn't a Stamped backup."

### Accounts (only when Supabase is configured)

- [ ] Magic link email arrives and returns to `/settings` signed in.
- [ ] First sign-in with guest data and an empty account uploads the guest data.
- [ ] Changes on device A appear on device B after reload; header shows Saving… then Synced.
- [ ] Username rules and "That username is taken." message; public profile at `/u/<username>` shows map and counts only, no notes; private profile shows "Profile not found".
- [ ] Sign out.
- [ ] Delete account data asks for a second press ("Yes, delete synced data"); after it, the `travel_data` and `profiles` rows are gone in Supabase, the person is signed out, and the map in the browser is unchanged.

### Analytics (production host, or when a key is set)

- [ ] Events arrive in PostHog with no person profile and no cookies set: `mark` (with `status`) from the list, map, globe and swipe deck; `share_image`, `share_link_copied`, `data_export`.
- [ ] With Do Not Track on, no requests go to PostHog.

### Platform

- [ ] Install to home screen (Android Chrome, iOS Safari); icon and name are right; shortcuts work on Android.
- [ ] After one visit, go offline: `/`, `/list`, `/swipe`, `/globe`, `/passport`, `/stats` load and the map draws.
- [ ] Lighthouse mobile on the production URL: performance, accessibility, best practices and SEO each 90 or more.
- [ ] `/sitemap.xml` lists 259 URLs; `/robots.txt` disallows `/p`, `/settings`, `/u/`.
- [ ] Accessibility checks in [accessibility.md](accessibility.md#manual-checks).

## Acceptance criteria mapping

| PRD feature | Automated coverage | Manual |
| --- | --- | --- |
| F1 What counts | Unit: catalogue; stats totals | US state marks parent |
| F2 Statuses | E2E 1, 2, 3 | All three statuses on each surface |
| F3 Details | E2E 2 (year, rating) | Visits, note, persistence |
| F4 Map | E2E 2 (search, sheet) | Clicks, zoom, dots, quick tap |
| F5 Scratch-off | | Yes |
| F6 List | E2E 1, 4 | Tabs, search, filters |
| F7 Swipe | E2E 3 (keyboard) | Gestures, decks, undo |
| F8 Globe | | Yes |
| F9 Stats | Unit: totals, byContinent, landArea, rarity | Figures render |
| F10 Badges | Unit: milestone badges | Progress display |
| F11 Goal | Unit: goal pace | Set, update, clear |
| F12 Suggestions | Unit: neighbours suggested | Reasons shown |
| F13 Farthest, antipode | Unit: farthest, antipode | Home picker |
| F14 Passport | E2E 1 (stamp present) | Pages, spreads |
| F15 Timeline | E2E 2 ("1 countries by 2019") | Play, slider |
| F16 Year in review | | Yes |
| F17 Island collector | | Yes |
| F18 Food passport | Unit: every country has a dish | Ticking |
| F19 Quiz | | Yes |
| F20 Trip journal | | Yes |
| F21 Best time to go | Unit: every country has best months | Month change |
| F22 Share image | | Yes |
| F23 Share link | Unit: share round-trip; E2E 4 | Truncated link |
| F24 Compare | | Yes |
| F25 Public profile | | When Supabase is on |
| F26 Guest storage | E2E 1 (state across pages) | Reload, private window |
| F27 Sign-in and sync | | When Supabase is on |
| F28 Export, import, clear | | Yes |
| F29 Settings | | Yes |
| F30 PWA and offline | | Install, offline |
| F31 Accessibility | E2E 2 (combobox, dialog, radio, Escape), E2E 3 (keyboard) | [accessibility.md](accessibility.md) |
| F32 Analytics | | When PostHog is on |
| F33 SEO pages | E2E 5 | Sitemap, robots, Lighthouse SEO |
| F34 About, privacy, terms | | Content review |
| Map rendering correctness | Unit: map geometry (`fixWinding`) | Visual check after `npm run data` |
