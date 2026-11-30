# Design system

Stamped looks like a passport: cream paper, navy document ink, a burgundy cover, and rubber-stamp inks for statuses. Everything is defined as CSS variables in `src/app/globals.css` and exposed to Tailwind as colour and font utilities through `@theme inline`.

## Colour tokens

Dark values apply automatically under `prefers-color-scheme: dark`. There is no manual theme switch.

| Token | Tailwind utility | Light | Dark | Used for |
| --- | --- | --- | --- | --- |
| `--paper` | `bg-paper`, `text-paper` | `#f6f1e6` | `#12151f` | Page background |
| `--paper-2` | `bg-paper-2` | `#ece4d2` | `#1a1f2c` | Hover backgrounds, inactive month cells, progress track, globe sea |
| `--card` | `bg-card` | `#fffdf8` | `#1d2232` | Cards, fields, dialogs |
| `--ink` | `text-ink`, `bg-ink` | `#1a2238` | `#efe8d8` | Body text, outlined buttons, selected tabs (`bg-ink text-paper`) |
| `--ink-2` | `text-ink-2` | `#4a5268` | `#a8aec0` | Secondary text, labels |
| `--line` | `border-line` | `#d8cfbb` | `#2e3548` | Borders, dividers, graticule, unfilled stars |
| `--land` | `bg-land` | `#e2d9c4` | `#2a3042` | Unmarked land on maps |
| `--land-line` | (variable only) | `#c4b89c` | `#3b4259` | Country borders on maps |
| `--sea` | (variable only) | `#f6f1e6` | `#12151f` | Sea on the flat map |
| `--visited` | `text-visited`, `bg-visited`, `border-visited` | `#c4372c` | `#ef5b4c` | Visited status, primary buttons, headline numbers, counter |
| `--lived` | `text-lived`, `bg-lived` | `#1f5f45` | `#3fae7f` | Lived there status, good months, goal progress, correct quiz answer |
| `--want` | `text-want`, `border-want` | `#2457a6` | `#6b9ae8` | Want to go status, text links |
| `--violet` | `text-violet` | `#6a3d9a` | `#a57be0` | Compare: places you have both been; one stamp ink |
| `--gold` | `text-gold`, `border-gold` | `#8a6410` | `#d9ab3c` | Stars, badges, highlights, current year in timeline, food progress |
| `--focus` | (variable only) | `#f2b705` | `#f2b705` (not overridden) | Still defined but no longer used; the focus outline now uses `--want` |
| `--cover` | `bg-cover` | `#5b1a24` | `#3a1118` | Passport cover, app icon background, manifest theme colour |
| `--on-accent` | `text-on-accent` | `#ffffff` | `#12151f` | Text on solid status colours (active status buttons, primary buttons, good-month cells) |

The share image does not use these variables. It uses a fixed light palette in `src/lib/shareImage.ts` (light-theme values; it does not draw anything in gold) so it looks the same wherever it is posted.

### Status colours

| Status | Colour | On maps | In buttons | On stamps |
| --- | --- | --- | --- | --- |
| Visited | `--visited` (red) | Solid fill | Outline in red; solid red with `--on-accent` text and a check mark when active | "Admitted" |
| Lived there | `--lived` (green) | Solid fill | Same pattern in green | "Resident" |
| Want to go | `--want` (blue) | Diagonal blue stripes over land (`#hatch-want`), so it is distinguishable without colour | Same pattern in blue | "Visa pending", dashed outline |
| None | `--land` | Plain land | Not pressed | |

### Map colour meanings

| Map | Colour | Meaning |
| --- | --- | --- |
| Home, shared view, public profile | Red | Visited |
| | Green | Lived there |
| | Blue stripes (blue dot for small places) | Want to go |
| | Land | No status |
| | Gold foil gradient (`#c9b27a` to `#eadcb0` to `#b3955a`) | Scratch-off mode: unmarked, still to scratch |
| | Card-coloured dot with ink outline | Small unmarked place (shown at 2.5x zoom or more) |
| Globe | Red, green; blue at 55% opacity | Visited, lived, want to go (no stripes on the globe) |
| Compare | Violet | Both of you have been |
| | Red | Only you |
| | Blue stripes (`#hatch-only-them`, `--want` over land) | Only your friend |
| Timeline replay | Gold | First visited in the selected year |
| | Red or green | Visited or lived in an earlier year |
| Quiz (map mode) | Red with a gold outline | The country to name |
| Trip journal | Red, with a dashed ink line | Trip stops and route |
| Share image | Red, green; blue at about 40% opacity | Visited, lived, want to go |

In the compare view, "only your friend" is blue everywhere: blue stripes on the map, a blue list swatch and a blue count. "Both" is violet and "only you" is red.

## Typography

Loaded with `next/font/google` in `src/app/layout.tsx` and exposed as Tailwind font families.

| Role | Font | Weights | Tailwind | Where |
| --- | --- | --- | --- | --- |
| Display | Barlow Condensed (`--font-barlow`), fallback Arial Narrow | 600, 700, 800 | `font-display` | `h1` to `h3` (by default), headline numbers, wordmark |
| Text | Inter (`--font-inter`), fallback system-ui | variable | `font-sans` (default) | Body, controls |
| Stamp | Courier Prime (`--font-courier`), fallback Courier New | 700 | `font-stamp`, `.stamp-text` | Stamps, small caps labels, counter |

| Element | Size |
| --- | --- |
| Body | 16px, line height 1.5 |
| Headings | Display font, line height 1.05, letter spacing −0.01em |
| Page title (`PageTitle`) | `clamp(32px, 4.5vw, 48px)` bold |
| Home and shared-view headline | `clamp(34px, 5vw, 52px)` bold |
| Section heading | 24px (`text-2xl`) bold |
| Labels (`.label`) | 14px, 600, `--ink-2` |
| Fields | 16px (prevents zoom on focus in iOS Safari) |

Use `.tnum` (tabular numbers) for counts that change.

## Layout

| Rule | Value |
| --- | --- |
| Content width | max 1240px, centred |
| Side gutter | `max(4vw, 16px)` |
| Header | 56px, sticky, translucent paper with blur |
| Bottom nav (below 1024px) | 6 items, at least 56px tall, respects the safe-area inset |
| Breakpoints | Tailwind defaults: `sm` 640px, `md` 768px, `lg` 1024px. Top nav and footer from `lg`; bottom bar below `lg` |
| Card radius | 14px; buttons and fields 10px; chips and status buttons fully rounded |

## Components

### CSS component classes (`globals.css`, `@layer components`)

| Class | Description |
| --- | --- |
| `.paper-card` | `--card` background, 1px `--line` border, 14px radius. The base of every panel. |
| `.guilloche` | Faint concentric rings and ruled lines, like a passport page. Used on empty states, the detail sheet, swipe cards and passport pages. |
| `.btn` | Inline-flex, min height 44px, 0 1rem padding, 10px radius, 600 weight, 1.5px `--ink` border, transparent background; hover tints with 8% ink. |
| `.btn-primary` | Solid `--visited` background and border, `--on-accent` text; darker on hover. One per view for the main action. |
| `.btn-quiet` | `.btn` with a `--line` border, for secondary actions. Toggle buttons add `bg-ink text-paper` when pressed. |
| `.field` | Full-width input, select or textarea; min height 44px, 16px text, 1.5px `--line` border, 10px radius, `--card` background. |
| `.label` | 14px, 600, `--ink-2`. |
| `.stamp-text` | Courier Prime, uppercase, bold. |
| `.tnum` | Tabular numbers. |
| `.thud` | The stamp landing animation. |
| `.sr-only-focusable` | Visually hidden until focused (skip link). |

### React components (`src/components/ui.tsx` and others)

| Component | Description |
| --- | --- |
| `StatusButtons` | Group of three pill toggles (Visited, Want to go, Lived there) with `aria-pressed`. Sizes `md` and `sm` (smaller text and padding, used on country pages); both are at least 44px tall. |
| `Stars` | 1 to 5 star radio group, 44px buttons; gold for selected, `--line` for the rest. |
| `PlaceSearch` | ARIA combobox over all places; up to 8 results with flag and kind. |
| `ProgressBar` | 10px rounded bar with `role="progressbar"`; colour defaults to `--visited`. |
| `PageTitle` | Page `h1` with an optional slot on the right. |
| `Empty` | Guilloche card with a heading and guidance, for empty states. |
| `Stamp` | Generated SVG entry stamp. Shape (circle, rounded rectangle, octagon or oval), ink (visited, want, lived, violet or gold) and tilt (−12° to +12°) come from a hash of the place id, so a place always gets the same stamp. Text: status label, name (shortened past 16 characters), code and year. |
| `Silhouette` | Outline of one place, or a locator globe for tiny places. |
| `WorldMap`, `Globe` | See [technical design](technical-design.md#map-rendering). |
| `PlaceSheet` | Detail dialog: side sheet (420px) from `md`, bottom sheet on phones. |
| `ShareDialog` | Centred dialog with image preview, size toggle, download, native share and link. |

## Iconography

- Navigation icons are 24px-grid stroke icons (1.8px stroke, round caps) drawn inline in `AppShell`, hidden from assistive technology.
- The logo is a double ring with a tick in `--visited`; `public/icon.svg` is the app icon on the `--cover` background.
- Flags are emoji from the place data and are always `aria-hidden` next to a text name (except in the flag quiz, where the flag has the label "Flag to identify").

## Motion

| Motion | Duration and easing | Reduced motion |
| --- | --- | --- |
| Stamp "thud" when a place is marked (detail sheet) | 0.3s ease-out, scale 1.5 to 1 with fade-in, keeps the stamp's tilt | Disabled |
| Map fill change | 300ms fill transition | Not disabled |
| Progress bars | 500ms width transition | Not disabled |
| Swipe card release and fly-out | 0.18s ease-out | Not disabled |
| Globe auto-spin | About 8° a second | Disabled; the globe still moves when dragged or when search turns it to a place |
| Timeline replay | One year every 0.7s, started by the person | Not affected (person-initiated) |
| Smooth scrolling | | Forced to `auto` |

## Writing style

- Plain, short English; sentence case for headings and buttons ("Share my map", "Email me a sign-in link").
- Address the person as "you"; describe what happens ("Saving marks every stop as visited").
- Passport vocabulary in small doses: "stamps", "entries", "Admitted", "Entry refused" on the 404 page.
- Numbers as digits; "N of 195 countries".

## Accessibility notes for designers

- Never use colour alone for status: want-to-go uses stripes on the flat map, a dashed outline on stamps, and every status button has a text label and a check mark when active. The globe and share image use opacity rather than a pattern (see [accessibility](accessibility.md)).
- Keep interactive targets at least 44 by 44px. `.btn`, `.field`, status buttons, stars, map toolbar labels and trip stop controls all are; small chips (about 32 to 36px tall) are the remaining exception, listed in [accessibility](accessibility.md).
- The focus outline is 3px `--want` blue with a 2px offset: about 6.2:1 against light paper (6.9:1 on cards) and 6.4:1 against dark paper (5.6:1 on cards). Check new components in both themes.
- Light `--gold` (`#8a6410`) is 4.8:1 on paper and 5.3:1 on cards, but only 4.2:1 on `--paper-2`, so avoid small gold text on `paper-2` backgrounds (the "Earned" badge label is one such case). Dark gold is 8.5:1 on paper.
