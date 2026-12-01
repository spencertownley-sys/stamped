# Decision log

Decisions that shaped Stamped, with the date they were recorded and the reason. Newest decisions go at the bottom. When a decision changes, add a new entry that supersedes the old one rather than editing it.

## Product decisions chosen by the owner

Recorded 2026-11-30. These are the owner's choices, recorded verbatim.

- Name: Stamped
- Ways to mark: clickable world map, searchable list by continent, swipe deck, 3D spinning globe (plus scratch-off map mode)
- Country count: 195 = 193 UN members + Vatican City + Palestine
- Territories and islands: tracked separately as a second count
- Statuses: Visited, Want to go, Lived there (visited and lived both count)
- Details per country: year of first visit, number of visits, short note, star rating
- Stats: total and % of world, per-continent progress, land area covered, rarity score
- Accounts: guest first, optional sign-in
- Sharing: share image, public profile link, compare with a friend
- Visual direction: passport and stamps
- Stack: Next.js on Vercel; database Supabase Postgres
- Repo: public, MIT licence
- Platform extras: installable PWA, full keyboard and screen-reader support, privacy-friendly analytics (PostHog), SEO country pages
- 14 ideas chosen: passport stamp book, timeline replay, scratch-off map, next country suggestions, badges and milestones, year in review, personal goal, microstate and island collector, farthest from home, antipode finder, food passport, flag and map quiz, trip journal, best time to go
- Owner note: add an option to count US states and Canadian provinces (built: 50 states + DC, 13 provinces/territories, toggle in Settings and on the map)

## Implementation decisions

| ID | Date | Decision | Reason | Where in the code |
| --- | --- | --- | --- | --- |
| D-01 | 2026-11-30 | Sign-in uses Supabase Auth (email magic link) rather than Clerk. | One service for auth and data, with row-level security on the data tables. Clerk secret keys could not be provisioned from the build environment. | `src/lib/sync.ts` (`sendMagicLink`, PKCE flow), `supabase/migrations/20261130000000_init.sql` |
| D-02 | 2026-11-30 | The app ships guest-only. Sync code and the database migration are ready but dormant; sync turns on when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set. | The Supabase project could not be created during the build because the owner's free Supabase plan already has its 2 active projects. | Superseded by D-16 on 2026-12-01; see [deployment.md](deployment.md#accounts-and-sync-supabase-on-since-2026-12-01) |
| D-03 | 2026-11-30 | Share links encode the visited, want-to-go and lived lists in the URL fragment, compressed with lz-string. | Sharing and compare work without accounts, and no data reaches the server (browsers do not send the fragment). | `src/lib/share.ts`, `/p` and `/compare` routes |
| D-04 | 2026-11-30 | PostHog analytics is wired but off until `NEXT_PUBLIC_POSTHOG_KEY` is set. It is configured with memory persistence (no cookies), no person profiles, no session recording, no autocapture, and Do Not Track respected. | Privacy-friendly analytics as chosen by the owner, with nothing collected by default. | `src/lib/analytics.ts` |
| D-05 | 2026-11-30 | Map data is Natural Earth 1:50m via the world-atlas package, simplified with mapshaper. Tiny places are drawn as dots. No planar dissolve. Ring winding is normalised at load time (`fixWinding` in `src/lib/hooks.ts`) and covered by a unit test. | 50m keeps small countries recognisable at a reasonable file size. Mapshaper dissolves on a plane, which invents edges across the antimeridian (Russia, Fiji). Simplified TopoJSON can come out with rings wound the wrong way, which d3-geo reads as a shape covering most of the globe. | `scripts/build-data.mjs`, `src/lib/hooks.ts`, `src/lib/stats.test.ts` ("map geometry") |
| D-06 | 2026-11-30 | Rarity bands, best months, signature dishes and facts were compiled for the app and are approximate guidance. | No single open dataset covers them. They are labelled as approximate in the UI, on the About page and in the Terms. | `data-src/country-extras.json` |
| D-07 | 2026-11-30 | Guest data lives in the browser in one zustand store persisted to `localStorage` under the key `stamped:v1`. | Guest-first: no sign-up, instant saves, works offline. One JSON document also makes export, import and account sync simple. | `src/lib/store.ts` |
| D-08 | 2026-11-30 | Account sync stores the whole record as one JSONB document per user and resolves conflicts by "newer copy wins as a whole". On first sign-in, local guest data is kept if the account is empty. | Simple and predictable for a single-person record; avoids a per-field merge engine for the MVP. | `pull` and `push` in `src/lib/sync.ts` |
| D-09 | 2026-11-30 | Public profiles are read through a `security definer` SQL function that returns only each place's status. | Notes, ratings, years and trips never leave the database for other viewers, while the owner's own rows stay locked down by row-level security. | `public_travel_record` in the migration |
| D-10 | 2026-11-30 | Country and territory guide pages (249) are statically generated at build time. | SEO country pages that load fast and need no server work per request. | `src/app/countries/[slug]/page.tsx` (`generateStaticParams`) |
| D-11 | 2026-11-30 | Map outlines are served as static TopoJSON from `public/geo/` and fetched on demand, not bundled into JavaScript. | Keeps the JavaScript bundle small; the service worker caches the files for offline use. | `useGeo` in `src/lib/hooks.ts`, `public/sw.js` |
| D-12 | 2026-11-30 | Code is MIT; the generated place catalogue (`src/data/places.json`) is a derived database under the ODbL 1.0; Natural Earth outlines are public domain. | world-countries, the source of names, codes and borders, is ODbL 1.0, whose share-alike terms carry over to databases built from it. Attribution is on the About page and in `scripts/build-data.mjs`. | `src/app/about/page.tsx`, `scripts/build-data.mjs`, [data sources](data-sources.md) |
| D-13 | 2026-11-30 | Analytics tracks a status change once, centrally, in the store's `setStatus` (`mark` with `{ status }`) instead of in each component. | Covers every input method (map, list, sheet, globe, swipe, scratch-off) so the activation metric is measurable, and keeps marking code free of analytics calls. | `src/lib/store.ts` |
| D-14 | 2026-11-30 | Signed-in people can delete their synced record and profile themselves; removing the Supabase Auth user is done by the site owner on request. | Deleting an auth user needs a service-role key, which the client-only app does not hold. | `deleteAccountData` in `src/lib/sync.ts`, delete policies in the migration, `/privacy` |
| D-15 | 2026-12-01 | PostHog analytics runs in its own PostHog organization and project ("Stamped"), with the project key built into the code and used only on the production host. | The free plan allows one project per organization and the owner's other app uses theirs; keeping data separate beats sharing a project. The build environment's Vercel connection could not set environment variables on this project, and project keys are public by design. Gating on the host keeps development, previews and forks out of the data. | `src/lib/analytics.ts`, [deployment](deployment.md#analytics-posthog-on-since-2026-12-01) |
| D-16 | 2026-12-01 | Accounts use a dedicated Supabase project, `stamped`; the owner chose to pause TaskParty to free the free-plan slot. The URL and publishable key are built in for the production host, as with analytics. | Keeps Stamped's users and email settings separate from other apps. The build environment cannot set Vercel environment variables for this project, and both values are public by design. | `src/lib/sync.ts`, [deployment](deployment.md#accounts-and-sync-supabase-on-since-2026-12-01) |
