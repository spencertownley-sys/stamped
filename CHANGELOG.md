# Changelog

All notable changes to Stamped are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## Unreleased

- Scheduled GitHub Action keeps the Supabase database from pausing (a read-only query every 3 days).
- Live at https://stamped-murex.vercel.app.
- Analytics on: anonymous PostHog events from the production site only (own project, IPs discarded, no cookies, profiles or replays). Privacy page updated.
- Accounts and sync on: email sign-in, automatic sync, public profiles and account data deletion, backed by a dedicated Supabase project with row-level security. Sign-in emails reach Supabase team members only until custom SMTP is set up.
- `E2E_BASE_URL` runs the Playwright suite against a deployed site.
- CI generates Next.js route types (`next typegen`) before type-checking.

## 0.1.0 — 2026-11-30

Initial release.

### Counting

- 195 countries (193 UN members plus Vatican City and Palestine) as the headline count.
- 54 territories and islands counted separately.
- Optional count of 51 US states (including DC) and 13 Canadian provinces and territories, switched on in Settings or on the map. Marking a state or province also marks its country.
- Statuses: Visited, Want to go, Lived there; visited and lived both count.
- Details per place: year of first visit (or planned year), number of visits, note, star rating.

### Ways to mark

- Clickable world map with zoom, search, legend, quick-tap mode and dots for tiny places.
- Scratch-off map mode.
- Searchable checklist by continent with tabs for countries, territories, US states and Canadian provinces.
- "Show territories" setting that hides the territory count on the map, the home headline, stats and the list.
- Swipe deck with touch gestures, buttons and keyboard shortcuts, several decks and undo.
- 3D spinning globe with drag, zoom and search.
- Trip journal: trips with dates, ordered stops and a route line; saving a trip marks its stops (and the USA or Canada for state and province stops).

### Stats and collections

- Stats: total and % of the world, per-continent progress, land area covered, rarity score.
- Badges and milestones, personal goal with pace, farthest from home, antipode finder, next country suggestions.
- Passport stamp book with generated entry stamps.
- Timeline replay and year in review.
- Microstate and island collector, food passport, flag and map quiz, best time to go.

### Sharing

- Share image in post (1:1) and story (9:16) sizes, with download and native share.
- Share links that carry the map in the URL fragment (lz-string); read-only shared view at `/p`.
- Compare with a friend from a share link (violet both, red only you, blue stripes only them).
- Public profile pages at `/u/<username>` (available once accounts are switched on).

### Accounts and data

- Guest-first: everything saves to the browser (`localStorage` key `stamped:v1`).
- Export, import and clear.
- Optional Supabase email magic-link sign-in with automatic sync and public profiles; database migration with row-level security. Off until configured.
- "Delete account data" in Settings removes the synced record and profile rows and signs out.

### Platform

- Installable PWA with manifest, icons and an offline-capable service worker.
- Keyboard and screen-reader routes: skip link, search combobox, labelled status toggles, modal dialogs that trap focus, close on Escape and restore focus (`useDialog`), More menu that closes on Escape, swipe and quiz keyboard shortcuts, reduced-motion support.
- 44px targets for status buttons, rating stars, trip stop controls and map toolbar options; blue focus outline with at least 5.6:1 contrast in both themes.
- Light and dark themes in a passport-and-stamps visual style.
- 249 statically generated country and territory guide pages, country index, sitemap, robots rules and JSON-LD.
- Privacy-friendly PostHog analytics, off until configured. Every status change is tracked once as `mark`, plus share, export, compare, trip and quiz events.
- About page with data credits (place data under ODbL 1.0), and draft privacy and terms pages linked from the More menu and footer.

### Development

- Data build script (`npm run data`) from world-countries, Natural Earth via world-atlas, and compiled country extras.
- Icon and Open Graph image generator (`scripts/make-icons.cjs`).
- Unit tests (Vitest) for the catalogue, stats, share links and map geometry.
- End-to-end tests (Playwright) for five scenarios on desktop and phone.
- GitHub Actions CI: typecheck, lint, unit tests, build, end-to-end tests.
- Project documentation in `docs/`.
