# Deployment runbook

Stamped deploys to Vercel as a standard Next.js project. With no environment variables set it runs fully as a guest app. Accounts (Supabase) and analytics (PostHog) switch on by adding environment variables and redeploying.

Production URL: https://stamped-murex.vercel.app (Vercel project `stamped` in the `spencer-s-projects18` team, deploying `main` of `spencertownley-sys/stamped`).

## Environment variables

All variables are optional. Every `NEXT_PUBLIC_` variable is inlined into the JavaScript at build time, and `SITE_URL` is used when pages are prerendered, so **changing any of them needs a new deployment**.

| Variable | Example | Used by | Effect when unset |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://stamped-murex.vercel.app` | `src/lib/site.ts`: `metadataBase`, sitemap, robots | Falls back to `https://$VERCEL_PROJECT_PRODUCTION_URL` (set automatically by Vercel), then `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | `src/lib/sync.ts` | Sign-in, sync and public profiles are off |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | `src/lib/sync.ts` | Same; both Supabase variables must be set |
| `NEXT_PUBLIC_POSTHOG_KEY` | `phc_…` | `src/lib/analytics.ts` | The built-in production key is used on `stamped-murex.vercel.app`; everywhere else analytics is off |
| `NEXT_PUBLIC_POSTHOG_HOST` | `https://eu.i.posthog.com` | `src/lib/analytics.ts` | `https://us.i.posthog.com` |
| `VERCEL_PROJECT_PRODUCTION_URL` | (set by Vercel) | `src/lib/site.ts` | |

`.env.example` lists them. For local development, copy it to `.env.local` (git-ignored). The Supabase publishable key and PostHog project key are public by design; there are no server secrets.

## First deploy

Done on 2026-12-01; kept here for rebuilding the setup from scratch. The build environment could not do these steps itself: its Vercel connection cannot create projects, and it is not allowed to create GitHub repositories.

1. **Create the repository.** On GitHub, create an empty **public** repository `spencertownley-sys/stamped` (no README, licence or .gitignore, since the project already has them). This is the URL in `REPO_URL` (`src/lib/site.ts`) and the footer's "Source code" link.
2. **Push `main`.** From the project folder: `git remote add origin https://github.com/spencertownley-sys/stamped.git` then `git push -u origin main`.
3. **Import into Vercel.** Go to https://vercel.com/new, import the repository, choose the Next.js framework preset and keep the default build settings (`npm install` with `.npmrc` setting `legacy-peer-deps=true`, `npm run build`). No environment variables are needed.
4. **Give it a public production domain.** `stamped.vercel.app` belongs to someone else, so the project uses `stamped-murex.vercel.app` (Settings → Domains). Team-scoped URLs such as `stamped-spencer-s-projects18.vercel.app` sit behind Vercel Deployment Protection and ask visitors to log in; the production domain is public. If the domain changes, update the README (sitemap and metadata follow `VERCEL_PROJECT_PRODUCTION_URL` automatically).
5. Set the Node.js version to 22 (Settings → General) to match CI, and redeploy if it changed.
6. Optionally set `NEXT_PUBLIC_SITE_URL` to the production URL. Without it, Vercel's `VERCEL_PROJECT_PRODUCTION_URL` is used.

From then on, pushes to `main` deploy to production and pull requests get preview deployments.

### Smoke test after each production deploy

Run the browser suite against the live site: `E2E_BASE_URL=https://stamped-murex.vercel.app npm run e2e`. Then check by hand:

- `/` loads, a country can be marked, and the count persists after reload.
- `/countries/iceland` renders server-side (view source contains "Best time to visit Iceland").
- `/sitemap.xml` uses the production URL; `/robots.txt` and `/manifest.webmanifest` load.
- Share dialog link starts with the production origin and opens at `/p#…`.
- In DevTools → Application, the service worker `sw.js` is active.

## Enable accounts and sync (Supabase)

The code and migration are ready (see [decision D-02](decision-log.md)). The project could not be created during the build because the owner's free Supabase plan already had its 2 active projects.

1. **Free a project slot or upgrade.** Pause or delete one of the existing free projects, or upgrade the Supabase organisation to a paid plan.
2. **Create the project.** Choose a region close to most users and save the database password somewhere safe.
3. **Apply the migration.** In the SQL editor, run the contents of `supabase/migrations/20261130000000_init.sql`; or with the Supabase CLI, `supabase link --project-ref <ref>` then `supabase db push`. This creates `profiles`, `travel_data`, their row-level security policies and the `public_travel_record` function.
4. **Configure Auth.**
   - Authentication → Sign In / Providers: Email enabled (magic link is the default email sign-in).
   - Authentication → URL Configuration: Site URL = `<site>` (for example `https://stamped-murex.vercel.app`). Redirect URLs: add `<site>/settings`. The app sends `emailRedirectTo: <current origin>/settings`, so also add `http://localhost:3000/settings` for local development and a pattern for preview deployments if you want sign-in to work there.
   - Optionally set up custom SMTP: Supabase's built-in email sender has a low hourly limit.
5. **Add the environment variables** in Vercel (Production, and Preview if wanted): `NEXT_PUBLIC_SUPABASE_URL` (Project Settings → Data API) and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys, the publishable key).
6. **Redeploy** (Deployments → Redeploy, or push a commit).
7. **Verify** with the "Accounts" section of the [manual checklist](test-plan.md#manual-checklist): magic link sign-in returns to `/settings`, guest data uploads to an empty account, the header shows "Synced", a second device pulls the record, a public profile at `/u/<username>` shows statuses only, and "Delete account data" removes the person's rows.
8. Run the Supabase security and performance advisors and fix any findings.
9. Update `/privacy` if needed and get it reviewed (see [privacy and terms](privacy-and-terms.md)).

## Analytics (PostHog), on since 2026-12-01

- **Where:** PostHog US cloud, organization "Stamped", project "Stamped" (id 780464). It has its own organization because the free plan allows one project per organization and the owner's other app uses theirs.
- **How it is switched on:** the project API key is built into `src/lib/analytics.ts` and used only when the page is served from `stamped-murex.vercel.app`, so local development, preview deployments and forks send nothing. (The Vercel connection used to build the app could not see the project, so the key could not be set as an environment variable.) Project keys are public by design: they can send events but not read data.
- **Override:** setting `NEXT_PUBLIC_POSTHOG_KEY` (and `NEXT_PUBLIC_POSTHOG_HOST` for EU cloud) in Vercel takes precedence on any host. If the production domain changes, update `PRODUCTION_HOST` in `src/lib/analytics.ts` or set the variable.
- **Project settings** match the client: IP addresses discarded (`anonymize_ips`), autocapture off, session replay, console logs, performance capture, heatmaps, surveys and exception capture off; authorized URL `https://stamped-murex.vercel.app`; timezone America/Los_Angeles.
- **Dashboard:** "Stamped launch metrics" (https://us.posthog.com/project/780464/dashboard/2436884): page views and places marked, activation funnel (visit to first place marked, PRD goal 70%), places marked by status, sharing and export (PRD goal 25%), trips and quizzes, top pages. Visitor IDs live only in memory, so a full page reload counts as a new visitor; counts are per visit, not per person.
- **Alert:** "Visit-to-mark conversion below 50%" checks the activation funnel (last 30 days) once a day and emails the project owner when fewer than half of visits mark a place.
- **Bots and automated browsers are dropped by PostHog**, including the Playwright suite, so tests do not add events.
- **Verify** after changes: visit the site with Do Not Track off and confirm a `$pageview` and a `mark` event (mark any place) arrive in the Stamped project; confirm no cookies or local-storage keys from PostHog are set; with Do Not Track on, confirm no requests go to PostHog.

The configuration (memory persistence, no person profiles, no session recording, no autocapture, DNT respected) lives in `src/lib/analytics.ts`; do not change it in PostHog project settings alone.

## Custom domain

1. Add the domain in Vercel → Settings → Domains and follow the DNS steps.
2. Set `NEXT_PUBLIC_SITE_URL` to the new origin and redeploy.
3. If Supabase is on, update the Auth Site URL and add `<new origin>/settings` to Redirect URLs.
4. Share links made on the old domain keep working only while that domain still serves the app; keep the `vercel.app` domain active.

## Regenerating data and icons

These are developer steps; commit the outputs and deploy normally.

| Task | Command | Writes | Notes |
| --- | --- | --- | --- |
| Place catalogue and map outlines | `npm run data` | `src/data/places.json`, `public/geo/world.json`, `public/geo/na-admin1.json` | See [data sources](data-sources.md#regenerating-the-data). Run `npm test` afterwards. If `public/geo/` changed, bump `VERSION` in `public/sw.js`. |
| App icons and Open Graph image | `node scripts/make-icons.cjs` | `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `public/og.png` | Renders `public/icon.svg` with Playwright's Chromium (`npx playwright install chromium` first). The Open Graph image loads fonts from Google Fonts, so it needs network access. |

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and every pull request, on Ubuntu with Node 22:

1. `npm ci --legacy-peer-deps`
2. `npm run typecheck`
3. `npm run lint`
4. `npm test`
5. `npm run build`
6. `npx playwright install --with-deps chromium`
7. `npm run e2e -- --trace off`

Vercel deploys independently of CI. Protect `main` in GitHub so pull requests need a green CI run before merging, which keeps production deploys tested.

## Rollback

- **App code:** in Vercel → Deployments, pick the last good production deployment and use Instant Rollback (or "Promote to Production"). Then revert the bad commit on `main` so the next push does not redeploy it.
- **Environment variables:** remove or restore the variable in Vercel and redeploy. Removing both Supabase variables turns accounts off again; people's local data is unaffected because the browser copy is always kept.
- **Service worker:** a rollback deploys the previous `sw.js`. If a bad build has been cached, bump `VERSION` in `public/sw.js` in a new deploy; the activate step deletes old caches. Navigations are network-first, so pages update on the next online visit either way.
- **Map data:** revert `src/data/places.json` and `public/geo/*.json` together, and bump `VERSION` in `public/sw.js`.
- **Database:** Supabase migrations are not reversed automatically. To remove the schema, drop the function `public.public_travel_record(text)` and the tables `public.travel_data` and `public.profiles` in the SQL editor, after taking a backup. Free-plan projects have no point-in-time recovery; take a manual backup (`supabase db dump`) before schema changes.
- **Persisted browser data:** the `localStorage` key is `stamped:v1`. A release must never change the stored shape in a way older data cannot load; if it must, add a zustand `persist` `version` and `migrate` rather than changing the key.
