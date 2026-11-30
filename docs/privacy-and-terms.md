# Privacy and terms

The user-facing privacy notice and terms of use are pages in the app:

| Page | Route | Source |
| --- | --- | --- |
| Privacy | `/privacy` | `src/app/privacy/page.tsx` |
| Terms of use | `/terms` | `src/app/terms/page.tsx` |

Both are dated 30 November 2026 and both say on the page that they are plain-language drafts. **They need legal review before the site is relied on for compliance**, and again before accounts or analytics are switched on.

## Data handling summary

This is what the code does today. Keep the pages above in step with it.

| Situation | What is stored or sent | Where | Code |
| --- | --- | --- | --- |
| Guest use (default) | Map, details, notes, ratings, trips, dishes, quiz score and settings | The browser's `localStorage`, key `stamped:v1`, on that device only. Nothing is sent to Stamped. | `src/lib/store.ts` |
| Share link | Optional name, optional home country, and the visited, want-to-go and lived lists | Compressed into the URL fragment (after `#`), which browsers do not send to the server. Anyone with the link can read it. Notes, ratings, years, visits and trips are never included. | `src/lib/share.ts` |
| Share image | Generated on the device; downloaded or passed to the device's share sheet | Not uploaded by Stamped | `src/lib/shareImage.ts` |
| Export and import | A JSON file of the whole record | Downloaded to, and read from, the person's device | `src/components/SettingsView.tsx` |
| Accounts (off until configured) | Email address (Supabase Auth); a copy of the whole record; optional username, display name and public flag | Supabase Postgres, protected by row-level security so each person can read, write and delete only their own rows. "Delete account data" in Settings deletes the record and profile rows and signs out. The sign-in record (email) is removed by the site owner on request through the GitHub repository. | `src/lib/sync.ts`, `supabase/migrations/20261130000000_init.sql` |
| Public profile (opt-in, needs accounts) | Username, display name, and each place's status | Returned by a database function that strips notes, ratings, years, visits and trips | `public_travel_record` in the migration |
| Analytics (off until configured) | Anonymous page views and a few events (`mark` with the status set, `share_image`, `share_link_copied`, `data_export`, `compare`, `trip_saved`, `quiz_done`) with small properties such as status, mode or score | PostHog. No cookies (memory persistence), no person profiles, no session recording, no autocapture, `ip: false` in the client config, nothing sent when Do Not Track is on. Events never include country lists, notes or names. | `src/lib/analytics.ts` |
| Hosting | Standard request logs (IP address, user agent) | Vercel | |
| Fonts | Served from the site itself (`next/font` self-hosts Google Fonts at build time) | | `src/app/layout.tsx` |

## Points for the legal review

- Deletion: the privacy page now says people can delete their synced map and profile with "Delete account data" in Settings, and contact the site owner through the project's GitHub repository to have the sign-in record removed. Confirm a public GitHub repository is an acceptable contact route (it may expose the request publicly), or add a private contact address. The button has no confirmation step.
- The analytics paragraph says "We may count anonymous events". Update it once PostHog is switched on, and name the PostHog region (US or EU host).
- Supabase and PostHog act as processors once switched on; check whether a data processing agreement and a list of sub-processors are needed for the audience.
- Public profiles reveal want-to-go and lived places as well as visited ones. The settings text says "shows your map and counts, never your notes", which is accurate; check that is clear enough.
- Terms: facts, rarity bands, best months and dishes are guidance, not travel advice; maps are not a statement on borders. Keep those lines.
- Data licence: the place catalogue is an ODbL 1.0 database derived from world-countries; the About page carries the attribution (see [data sources](data-sources.md#licence-note-on-world-countries)).
- The repository is MIT-licensed (`LICENSE`); the terms cover the hosted site only.
