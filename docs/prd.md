# Product requirements: Stamped

Status: MVP built (version 0.1.0, 2026-11-30). This document describes what Stamped is for and what each feature must do. Every acceptance criterion below describes behaviour that exists in the code today unless it is marked as a gap.

Related: [technical design](technical-design.md), [information architecture](information-architecture.md), [test plan](test-plan.md), [roadmap](roadmap.md), [decision log](decision-log.md).

## Problem

People who travel like to know how many countries they have been to, but counting is fiddly:

- "How many countries are there?" has no single answer, so counts are hard to compare.
- Existing counters tend to require an account before you can tick anything, or offer only one way to mark places (usually a map, which is slow for 50+ countries and unusable with a keyboard).
- Territories (Greenland, Puerto Rico, Hong Kong) and sub-national places (US states) get mixed into the headline number or left out entirely.
- Sharing a count usually means sharing an account, or a screenshot.

Stamped makes the count quick, fair and personal: one clear definition of a country, several fast ways to mark places, no sign-up, and a passport-and-stamps feel that makes the record worth keeping and sharing.

## Users and personas

| Persona | Who they are | What they need from Stamped |
| --- | --- | --- |
| The quick counter | Has travelled a moderate amount, arrives from a search or a friend's share link, wants a number in a minute. | Mark 20 countries in under a minute without signing up; see "N of 195" straight away. |
| The completist | Frequent traveller who cares about the exact number and the rules behind it. | A clear definition (195), territories and US states/Canadian provinces counted separately, continent progress, rarity, badges. |
| The planner | Keeps a bucket list and plans the next trip. | Want-to-go status, suggestions for where next, best month to go, trip journal. |
| The sharer | Likes to post and compare. | A good-looking share image, a link a friend can open without an account, a side-by-side comparison. |
| The keyboard or screen-reader user | Cannot or prefers not to use a pointer on a map. | A complete, non-map route to every action: search, list and swipe deck all work by keyboard and announce state. |

## Goals

1. Let anyone count their countries without creating an account.
2. Offer several ways to mark places (map, list, swipe deck, globe, scratch-off) so the fastest one suits each person and device.
3. Use one fair, stated definition of "country" (195) and count everything else separately.
4. Make the record personal (years, visits, notes, ratings, trips) and fun to revisit (passport, timeline, year in review, badges).
5. Make sharing and comparing work without accounts or servers.
6. Be fast on phones, installable, usable offline, and accessible by keyboard and screen reader.
7. Help search engines and curious visitors with a useful page for every country and territory.

## Non-goals

- Not a booking, visa or travel-advice tool. Facts, rarity, dishes and best months are approximate guidance only.
- No social feed, followers, comments or leaderboards in the MVP.
- No server-side storage for guests. Nothing is uploaded unless a person signs in (and sign-in is switched off until Supabase is configured).
- No city-level or region-level tracking beyond US states (plus DC) and Canadian provinces and territories.
- No photo uploads or media storage.
- No statement on borders or disputes. Maps are simplified.
- No localisation in the MVP (English only).

## Success metrics

| Metric | Target | How it would be measured | Instrumentation today |
| --- | --- | --- | --- |
| Activation | 70% of new visitors mark at least one country | Share of first-time visitors with a `mark` event | Ready. `mark` fires from the store's `setStatus` with `{ status }`, so every way of setting a status is counted (map, quick tap, scratch-off, list, detail sheet, globe, swipe deck, country page). Stops added by saving a trip are covered by `trip_saved` instead. |
| Sharing | 25% of visitors who mark a country share or export | Share of those visitors with `share_image`, `share_link_copied` or `data_export` | Ready. Share image download and native share, link copy and data export from Settings are all tracked. |
| Performance | Lighthouse 90+ on mobile (performance, accessibility, best practices, SEO) | Lighthouse mobile run against the production URL | Not automated. Run manually (see [test plan](test-plan.md)). |
| Speed to log | A person can log 20 countries in under 60 seconds | Timed manual test on the list view and the swipe deck | Manual check (see [test plan](test-plan.md)). |

Analytics is on for the production site in its own PostHog project (see [deployment](deployment.md#analytics-posthog-on-since-2026-12-01)).

## Feature list and acceptance criteria

Feature IDs are used in the [test plan](test-plan.md) acceptance mapping.

### Counting model

**F1. What counts**

- The headline count is out of 195: the 193 UN member states plus Vatican City and Palestine.
- Taiwan, Kosovo, Western Sahara, Antarctica and dependent territories are not in the 195. They are territories (54 in total) with their own count.
- US states (50 plus Washington, D.C. = 51) and Canadian provinces and territories (13) are counted separately again.
- Visited and Lived there both count as "been"; Want to go does not.
- Marking a US state or Canadian province as Visited or Lived also marks the USA or Canada as Visited, if it was not already Visited or Lived.

**F2. Statuses**

- Each place has at most one status: Visited, Want to go or Lived there.
- Status buttons are toggles: pressing the active one clears it.
- In the detail sheet and on country pages, status buttons expose their state with `aria-pressed`.

**F3. Details per place**

- When a place has a status, the detail sheet shows a year field ("First visit (year)" when visited or lived, "Planned year" when want to go) and a note of up to 280 characters.
- When visited or lived, it also shows number of visits (1 to 999) and a 1 to 5 star rating (radio group; pressing the selected star clears it).
- Every change saves immediately to the device.

### Ways to mark

**F4. Clickable world map (home, `/`)**

- Shows the world in a Natural Earth projection with visited (solid red), lived (solid green) and want-to-go (blue hatching) fills and a legend.
- Clicking a country opens the detail sheet. With "Quick tap" on, clicking cycles the status: none, Visited, Want to go, Lived, none.
- Zoom and pan with mouse wheel, drag or the zoom in, zoom out and fit buttons (44 by 44 px). Zoom range 1x to 24x.
- Places too small to see (and the 13 places with no outline in the source data) are drawn as dots. Unmarked dots appear only once zoomed in (2.5x or more).
- A search box (combobox) finds any place by name, ISO code, official name or capital; Enter opens the top result, zooms the map to it and opens the detail sheet.
- The headline shows "N of 195 countries", percentage of the world, percentage of Earth's land, territories (when "Show territories" is on and at least one is marked), and states/provinces when that option is on.

**F5. Scratch-off mode**

- A "Scratch-off" checkbox on the home map covers unmarked land in gold foil.
- Dragging across places marks them Visited. It never downgrades a place already marked Lived.
- Pan and zoom are disabled while scratch-off is on; a hint explains how to turn it off.

**F6. Searchable list (`/list`)**

- Tabs for Countries, Territories and islands, US states, Canadian provinces, each showing "been / total". The Territories and islands tab is hidden when "Show territories" is off (unless it is the open tab).
- Grouped by continent (states and provinces in one group each) with a progress bar per group.
- Search by name or capital; filter by Show all, Been, Want to go, Not yet.
- Each row has Been, Want and Lived toggle buttons labelled for screen readers as "Visited: France", "Want to go: France", "Lived there: France". Tapping the name opens the detail sheet.

**F7. Swipe deck (`/swipe`)**

- One card at a time with flag, name, capital, outline (or a locator globe for tiny places), fact and best months.
- Drag right (more than 110 px) for Visited, up for Want to go, left to skip. Buttons do the same, plus "I lived here".
- Keyboard: Right arrow = Visited, Up arrow = Want to go, Left arrow = skip, L = Lived, Z = undo. Shortcuts are ignored while typing in a form field.
- Decks: most visited first, shuffled, each inhabited continent, territories and islands, US states and Canadian provinces. Only places with no status appear. Skips last for the session.
- Shows sorted and remaining counts, and an empty state when the deck is finished.

**F8. 3D globe (`/globe`)**

- A spinning orthographic globe drawn on canvas with the same status colours.
- Drag to rotate, wheel or buttons to zoom (0.8x to 6x), Spin button to start or stop rotation. Auto-spin is off when the person prefers reduced motion.
- Tapping a country (or within about 190 km of a small place) opens the detail sheet. Hovering with a mouse shows the name in the side panel.
- A search box rotates the globe to the chosen place and opens its sheet.

### Stats and collections

**F9. Stats (`/stats`)**

- Key figures: countries (of 195, with % of the world), territories (when "Show territories" is on), % of Earth's land with km², rarity score and rarest place, plus US states and provinces when that option is on.
- Per-continent progress for the six inhabited continents (out of their countries) and Antarctica (out of its 5 territories).
- Land area covered sums countries and territories that are visited or lived, over 148,940,000 km².
- Rarity score: each visited or lived country or territory scores 1, 2, 4, 8 or 16 points for rarity bands 1 to 5.

**F10. Badges and milestones** (on `/stats`)

- Milestones at 1, 10, 25, 50, 100, 150 and 195 countries.
- Set badges: all seven continents, four hemispheres, G7, Nordic, European microstates, six largest countries, Baltics, Benelux, island hopper (5 small island nations), off the beaten path (a rarity-5 place), lived abroad (2+ countries), food passport (10 dishes), map scholar (50 correct quiz answers), and "All of" each inhabited continent.
- With US states and provinces on: all 50 states, and all 13 provinces and territories. With a goal set: goal reached.
- Locked badges show progress (for example 3/7).

**F11. Personal goal** (on `/stats`)

- Set a target number of countries (1 to 195) and a year (this year or later); update or clear it.
- Shows progress and the number of new countries a year needed to reach it.

**F12. Next country suggestions** (home and `/stats`)

- Ranks unvisited countries by: borders a place you have been, on your want-to-go list, few left to finish a continent, and good to visit this month. Each suggestion shows its reasons.
- With nothing marked yet, suggests popular first stamps.

**F13. Farthest from home and antipode finder** (on `/stats`)

- After choosing a home country, shows the been place farthest from it (great-circle, centre to centre) in km.
- Shows the antipode of the home country's centre, the nearest country or territory to it, the closest place you have been, and "reached" when that is within 2,000 km.

**F14. Passport stamp book (`/passport`)**

- Every visited or lived place gets a generated entry stamp (shape, ink colour and tilt fixed per place) showing "Admitted" or "Resident", the name, code and first-visit year.
- Ordered by first-visit year, then name; six stamps per page, two pages per spread on wide screens; previous and next buttons.
- States and provinces appear only when that option is on. Empty state links to the map and list.

**F15. Timeline replay (`/timeline`)**

- Play fills the map in year by year (one year every 0.7 s); the current year is gold.
- A year slider, a bar chart of new places per year (each bar is a button), "N countries by YEAR", the places new in the selected year, and a list of been places without a year.
- Empty state explains how to add years.

**F16. Year in review (`/review`)**

- For each year that has first visits: a swipeable story of cards (new countries, total by year end, continents, farthest from home, rarest stamp, top-rated place, trips), the stamps from that year, and a Share button.

**F17. Microstate and island collector (`/islands`)**

- Five groups (European microstates, Pacific islands, Caribbean islands, Indian Ocean and Atlantic islands, city-states and small kingdoms; 35 countries) with progress, stamps for collected places and greyed flags for the rest.
- A second list of island territories (non-Antarctic territories under 30,000 km²).

**F18. Food passport (`/food`)**

- One signature dish for each of the 195 countries, grouped by continent with progress.
- Tick a dish as tried, whether or not you have visited; filter to every country or places you have been.
- The detail sheet has the same "tried" checkbox.

**F19. Flag and map quiz (`/quiz`)**

- Two modes: name the flag, or name the highlighted country on the map.
- Pools: countries I have not been to (falls back to all if fewer than 10), all 195, or one continent.
- Rounds of 10 with four options; keys 1 to 4 answer, Enter or Space moves on. Shows the right answer and capital. Stores the best round and the total correct answers.

**F20. Trip journal (`/trips`)**

- Create, edit and delete trips with a name (up to 60 characters), optional start and end dates, ordered stops (added by search, reordered with up and down buttons), and notes (up to 500 characters).
- Validates name, at least one stop and end date not before start date.
- Saving marks every stop as Visited (Lived stays Lived) and sets its first-visit year to the earlier of the existing year and the trip's start year. A stop in a US state or Canadian province also marks the USA or Canada as Visited.
- Each trip shows a map with its stops and a dashed route line, and the straight-line distance.

**F21. Best time to go (`/when`)**

- Pick a month (defaults to the current month). Shows want-to-go places at their best that month, want-to-go places better in another month, and new countries good that month (rarest first), each with a 12-month strip.

### Sharing

**F22. Share image** (Share dialog)

- Renders a 1080 by 1080 (Post 1:1) or 1080 by 1920 (Story 9:16) PNG in a fixed light passport palette with the count, % of the world, territories, states and provinces, a world map with dots for small visited places, and a stamp. Story adds per-continent bars.
- Download the image, or share it with the device's share sheet where the Web Share API supports files.

**F23. Share link** (Share dialog and `/p`)

- Produces a link of the form `<origin>/p#<code>` that carries the name, home country and the visited, want-to-go and lived lists, compressed into the URL fragment. Notes, ratings, years and trips are never included.
- Opening the link shows a read-only map, the headline stats and continent progress, with "Compare with my map" and "Start my own map" actions.
- A damaged link shows a clear error.

**F24. Compare with a friend (`/compare`)**

- Paste a share link (or the code after `#`), or a username when accounts are on. Opening `/compare#<code>` loads the friend directly.
- Shows counts for you, both and them; a map (violet both, red only you, blue stripes only them, matching the blue list swatch and count); lists of both, only you, only them; and places they want to go where you have been.

**F25. Public profile link (`/u/<username>`)** — dormant until accounts are on

- A signed-in person can set a username (3 to 24 lowercase letters, digits or underscores), a display name (up to 40 characters) and make the profile public.
- The public page shows the map and counts only. Notes, ratings, years and trips are removed on the server.

### Accounts and data

**F26. Guest-first storage**

- All data is saved in the browser under the key `stamped:v1` as soon as it changes. No sign-up is needed for any feature except public profiles.

**F27. Optional sign-in and sync** — dormant until Supabase is configured

- Email magic link sign-in on `/settings`. Once signed in, the record syncs automatically: pull once, then push changes 1.5 s after they stop. The header shows "Saving…", "Synced" or "Sync paused".
- First sign-in with an empty account keeps the guest data; otherwise the newer copy wins as a whole.
- Without configuration, Settings explains that sign-in is not switched on and points to export and share links.
- A signed-in person can press "Delete account data" to delete their synced record and profile from the database; they are then signed out and the copy in the browser is kept. Removing the sign-in record (email) itself needs the site owner.

**F28. Export, import and clear**

- Export the whole record as `stamped-backup.json`; import a backup (rejects files that are not version 1 Stamped data); clear the map with a confirmation step.

**F29. Settings**

- Name (used on the passport and share image), home country, show territories and islands as a second count (map, home headline, stats figures and list tab), count US states and Canadian provinces, quick tap.

### Platform

**F30. Installable PWA and offline**

- Web app manifest with name, icons (including maskable), theme colour and shortcuts to the checklist, swipe deck and stats.
- In production a service worker precaches the main pages and map data, serves static assets cache-first and pages network-first with an offline fallback.

**F31. Accessibility**

- Meets the checklist in [accessibility.md](accessibility.md): skip link, keyboard route to every action, visible focus, labelled controls, announced state, reduced motion, colour plus pattern for want-to-go. Known gaps are listed there.

**F32. Privacy-friendly analytics** — dormant until configured

- PostHog loads only on the production host (or when a key is set) and when Do Not Track is off; no cookies, no person profiles, no session recording, no autocapture. Events carry no country lists, notes or names.

**F33. SEO country pages**

- `/countries` explains the 195 count with per-continent counts and links to every country and territory.
- 249 static pages at `/countries/<slug>` (195 countries plus 54 territories) with facts, best time to visit, signature dish, neighbours, more in the same subregion, status buttons, canonical URL and schema.org JSON-LD.
- `sitemap.xml` lists the main pages and all 249 guides; `robots.txt` excludes `/p`, `/settings` and `/u/`.

**F34. About, privacy and terms**

- `/about` explains the counting rules and data sources; `/privacy` and `/terms` are plain-language drafts (see [privacy-and-terms.md](privacy-and-terms.md)).

## Release scope

### MVP (0.1.0, built)

Everything in F1 to F34 is built. Three features ship dormant and switch on with configuration only, no code change:

| Feature | Turned on by |
| --- | --- |
| F25 public profiles, F27 sign-in and sync | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and the migration applied |
| F32 analytics | `NEXT_PUBLIC_POSTHOG_KEY` |

### Later

See the [roadmap](roadmap.md): v1.1 turns on sync and analytics, adds a custom domain and localised country names, and closes the known gaps; later ideas include border-hop chains, household mode and a friends leaderboard.
