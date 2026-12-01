# Roadmap

What is built, what comes next, and ideas for later. Dates are not committed.

## MVP (0.1.0): done

Released 2026-11-30. Everything in the [PRD](prd.md) feature list, F1 to F34:

- Counting model: 195 countries, 54 territories counted separately, optional 51 US states (with DC) and 13 Canadian provinces and territories.
- Five ways to mark: clickable map (with quick tap), scratch-off map, searchable list by continent, swipe deck, 3D globe; plus trip journal and country guide pages.
- Statuses (Visited, Want to go, Lived there) and details (year, visits, note, rating).
- Stats: total and % of world, per-continent progress, land area, rarity score.
- The 14 chosen ideas: passport stamp book, timeline replay, scratch-off map, next country suggestions, badges and milestones, year in review, personal goal, microstate and island collector, farthest from home, antipode finder, food passport, flag and map quiz, trip journal, best time to go.
- Sharing: share image (post and story), share link, compare with a friend.
- Guest-first storage, export, import, clear.
- Installable PWA with offline support, keyboard and screen-reader routes, 249 static SEO country pages.
- Built but dormant: Supabase sign-in, sync and public profiles. PostHog analytics is on.

## v1.1: switch on and close gaps

### Turn on what is built

| Item | Notes |
| --- | --- |
| Turn on Supabase sync and public profiles | Free a Supabase project slot or upgrade, create the project, apply the migration, set env vars. Runbook in [deployment](deployment.md#enable-accounts-and-sync-supabase). Then run the sign-in and sync items in the [manual checklist](test-plan.md#manual-checklist). |
| ~~Turn on PostHog analytics~~ | Done 2026-12-01: own PostHog project, key built in for the production host, privacy page updated. Next: a dashboard for the PRD metrics. |
| Custom domain | Add it in Vercel, set `NEXT_PUBLIC_SITE_URL`, add it to Supabase Auth URLs. The share image footer picks up the new host automatically. |
| Legal review | Have `/privacy` and `/terms` reviewed; confirm the GitHub repository is an acceptable contact route for removing sign-in records. |

### Product

| Item | Notes |
| --- | --- |
| Localisation of country names | world-countries ships translations; add a language setting and translated UI strings. |
| Per-entry sync merge | Today the newer copy wins as a whole. Merge entries by their own `t` timestamp so edits on two devices are not lost. |
| Full account deletion | "Delete account data" removes the synced record and profile; removing the Supabase Auth user still needs the owner. Add a server-side function (for example a Supabase Edge Function) so people can delete the sign-in record themselves. |

### Accessibility

From [accessibility.md](accessibility.md#known-gaps):

- Raise the remaining small chips (compare lists, timeline, island territories, neighbours) to 44px.
- Close the More menu on an outside click.
- Use a pattern (not only opacity) for want-to-go on the globe and share image.
- Raise the contrast of the "Earned" badge label and the unfilled star outlines.
- Give the list and food passport tabs full tab semantics (tab panels, arrow keys) or use toggle buttons.
- Announce the next card in the swipe deck.
- Respect reduced motion for map fill, progress and swipe transitions.
- Run a full screen-reader pass (VoiceOver, NVDA, TalkBack).

### Engineering

- Bump the service worker cache version automatically when `public/geo/` changes (today it is a manual step).
- Add a Lighthouse CI check for the 90+ mobile target.
- Add a persisted-store `version` and `migrate` to the zustand `persist` options before the first schema change.
- Remove the unused `--focus` token from `globals.css`.

## Later ideas

From the ideas not chosen for the MVP:

| Idea | Sketch |
| --- | --- |
| Border-hop chains | Longest chain of visited countries you could cross by land, shown as a path. Uses the `borders` data already in the catalogue. |
| Household mode | Several people on one device or account, with a combined map and per-person counts. |
| Hello in the local language | A greeting for each country on the card and guide page. |
| UNESCO counter | Count World Heritage Sites visited, as a third list. |
| Countries per year of life | Countries visited divided by age, and a chart of countries per year since birth. |
| Friends leaderboard | Ranking among people you compare with (needs accounts). |
| Passport power lens | Colour the map by visa requirements for a chosen passport. |
| Distance travelled | Total distance from trips and home, beyond the current straight-line trip length. |
| Photo import | Read location data from photos to suggest countries and years (on device). |
| Fun facts card | A shareable card of surprising facts about your record. |
