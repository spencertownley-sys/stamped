# Information architecture

Every route, how people move between them, and the key flows.

## Routes

All routes live under `src/app/`. "Client view" means the page is a static shell that renders a client component which reads the person's data from the browser.

### Marking and viewing your map

| Route | Title | Purpose | Component |
| --- | --- | --- | --- |
| `/` | Stamped · Count the countries you've been to | Home: world map, headline count, search, quick tap, scratch-off and US/Canada toggles, legend, "Where next?" suggestions, links to other ways to count | `MapHome` |
| `/list` | Country checklist | Tick places off by continent with search, filters and tabs for countries, territories, US states, Canadian provinces | `PlaceList` |
| `/swipe` | Swipe deck | Sort unmarked places one card at a time | `SwipeDeck` |
| `/globe` | 3D globe | Spin a globe and tap places | `Globe` |
| `/passport` | Passport stamp book | A stamp for every place you have been | `PassportBook` |
| `/stats` | Travel stats | Key figures, continent progress, goal, farthest from home, antipode, badges, suggestions, rarity | `StatsView` |

### Extras (the More menu)

| Route | Title | Purpose | Component |
| --- | --- | --- | --- |
| `/timeline` | Timeline replay | Watch the map fill in year by year | `TimelineReplay` |
| `/review` | Year in review | A year's travel as a story of cards | `YearInReview` |
| `/trips` | Trip journal | Log trips with dates, ordered stops and a route | `TripJournal` |
| `/food` | Food passport | Tick off a signature dish from each country | `FoodPassport` |
| `/when` | Best time to go | Places at their best in a chosen month, bucket list first | `WhenToGo` |
| `/islands` | Island collector | Microstates and small island nations, plus island territories | `IslandCollector` |
| `/quiz` | Flag and map quiz | 10-question flag or map rounds | `Quiz` |
| `/compare` | Compare with a friend | Overlay a friend's map from a share link (or username when accounts are on). Accepts `#<code>` in the URL | `Compare` |
| `/countries` | How many countries are there? | Static guide: the 195 rule, counts per continent, links to every country and territory | Server component |
| `/settings` | Settings | Name, home country, what to count, quick tap, account and sync (including delete account data), export, import, clear. Not indexed | `SettingsView` |
| `/about` | About | How Stamped counts, data sources, open source | Server component |

### Shared and public pages

| Route | Purpose | Notes |
| --- | --- | --- |
| `/countries/<slug>` | Static guide for each of 195 countries and 54 territories: facts, best time to visit, what to eat, neighbours, more in the subregion, status buttons | 249 pages generated at build; other slugs (including states and provinces) return 404 |
| `/p#<code>` | Read-only view of a shared map with "Compare with my map" and "Start my own map" | Data is in the fragment; not indexed |
| `/u/<username>` | Public profile (map and counts only) | Works only when accounts are on; otherwise shows "Profile not found". Not indexed |
| `/privacy`, `/terms` | Draft legal pages | Linked from the More menu and the footer |
| (any unknown path) | 404 "Entry refused" page with a link back to the map | `not-found.tsx` |

### Generated files

| Path | Source |
| --- | --- |
| `/manifest.webmanifest` | `src/app/manifest.ts` |
| `/sitemap.xml` | `src/app/sitemap.ts` (10 main pages plus 249 guides) |
| `/robots.txt` | `src/app/robots.ts` (disallows `/p`, `/settings`, `/u/`) |
| `/sw.js`, `/geo/*.json`, `/icons/*`, `/og.png`, `/icon.svg` | `public/` |

## Navigation

```
Header (every page, sticky)
├── Logo "STAMPED" → /
├── Main nav (1024px and up): Map · Globe · List · Swipe · Passport · Stats
├── Sync status (640px and up, signed in only): Saving… / Synced / Sync paused
├── Counter "N / 195" → /stats
├── Share button (640px and up) → opens Share dialog
└── More button → toggles the More menu
    ├── Timeline replay        /timeline
    ├── Year in review         /review
    ├── Trip journal           /trips
    ├── Food passport          /food
    ├── Best time to go        /when
    ├── Island collector       /islands
    ├── Flag and map quiz      /quiz
    ├── Compare with a friend  /compare
    ├── Country guide          /countries
    ├── Settings and account   /settings
    ├── About                  /about
    ├── Privacy                /privacy
    ├── Terms                  /terms
    └── Share my map (under 640px only) → opens Share dialog

Bottom bar (under 1024px, fixed): Map · Globe · List · Swipe · Passport · Stats (icon + label)

Footer (1024px and up): Country guide · About · Privacy · Terms · Source code (GitHub)

Overlays (available from any page)
├── Place detail sheet: opened by tapping a place anywhere
└── Share dialog: opened from Share, Share my map, or the Year in review button
```

The current page is highlighted in both navs (`aria-current="page"`; ink pill at the top, red label at the bottom). The More menu closes when a link in it is chosen or when Escape is pressed; it does not close on an outside click (a minor gap). Below 1024px there is no footer, so Privacy and Terms are reached through the More menu.

## Key user flows

### 1. First visit

1. Arrive on `/` (or a country guide from search). The headline reads "Where have you been?" with "Tap the countries and islands you've visited. Everything saves on this device, no sign-up needed."
2. "Where next?" shows popular first stamps; "Other ways to count" links to the list, swipe deck, globe and trip journal.
3. Mark a first place by any route below. The header counter, headline ("1 of 195 countries"), progress bar and passport update at once. Nothing is asked of the person: no sign-up, no consent banner (analytics, when on, uses no cookies).

### 2. Mark places

| Route | Steps |
| --- | --- |
| Map, default | Click a country, or type in the search box and press Enter. The detail sheet opens; press Visited, Want to go or Lived there. |
| Map, quick tap | Tick "Quick tap". Each click cycles none, Visited, Want to go, Lived, none. No sheet opens. |
| Map, scratch-off | Tick "Scratch-off" and drag across the gold foil. Places under the pointer become Visited. Untick to pan and zoom again. |
| List | Choose a tab (Countries, Territories and islands, US states, Canadian provinces; the territories tab is hidden when "Show territories" is off), search or filter, then press Been, Want or Lived on each row. Press a name for details. |
| Swipe | Choose a deck. Drag right (Been), up (Want to go), left (Not yet), or use the buttons or keys (arrows, L for lived, Z to undo). |
| Globe | Drag to turn, tap a country, then set its status in the sheet. Or search to turn the globe to a place. |
| Trip journal | New trip, name it, add dates and stops, save. Every stop becomes Visited and gets the trip's year; a state or province stop also marks the USA or Canada. |
| Country guide | On `/countries/<slug>`, press a status button under the outline. |

To count US states and Canadian provinces, tick "US states and Canadian provinces" on the map or "Count US states and Canadian provinces" in Settings. The map then shows states and provinces instead of the USA and Canada, and the list and swipe deck already include them.

### 3. Add details

1. Open a place's detail sheet (tap it on any map, name in the list, a stamp in the passport, a suggestion, and so on).
2. With a status set, fill in first-visit year (or planned year for want-to-go), number of visits, rating and a note. Changes save as you type.
3. For visited or lived places, the entry stamp appears with a "thud". Tick the signature dish if you have tried it.
4. While the sheet is open, Tab stays inside it. Close with the × button, the backdrop or Escape; focus returns to where it was.

### 4. Share

1. Press Share in the header (or Share my map in the More menu on phones, or on Year in review).
2. Choose Post 1:1 or Story 9:16. The preview renders.
3. Download image, or Share… to use the device's share sheet.
4. Or copy the share link. Closing the dialog (×, backdrop or Escape) returns focus to the button that opened it. Anyone who opens it sees the map and counts at `/p`, with no notes, years or ratings.

### 5. Compare with a friend

1. A friend sends their share link. Opening it shows their map; press "Compare with my map" (goes to `/compare#<code>`).
2. Or go to `/compare` and paste the link (or a username, when accounts are on), then press Compare.
3. See counts for you, both and them, the overlay map, the three lists, and places they want to go where you have been.

### 6. Sign in (when accounts are switched on)

1. Go to Settings and scroll to "Account and sync".
2. Enter an email and press "Email me a sign-in link".
3. Open the link from the email. It returns to `/settings` signed in. If the account is empty, the map on this device is uploaded; if the account has a newer copy, it replaces the local one.
4. The header shows "Synced". Further changes push automatically.
5. Optionally set a username and display name and tick "Public profile" to get a `/u/<username>` link.
6. Sign out from the same section, or press "Delete account data" to delete the synced record and profile from the database (this also signs out; the map in this browser is kept).

When accounts are not switched on (the current deployment), step 1 shows a note explaining this and suggests export and import, or a share link, to move a map between devices.

### 7. Back up or move devices without an account

1. Settings → Your data → Export my data → Download backup (`stamped-backup.json`).
2. On the other device: Settings → Import a backup, choose the file. The record is replaced and the count of imported places is shown.
