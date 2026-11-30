# Accessibility

Target: WCAG 2.1 level AA, with full keyboard and screen-reader support as a product requirement (owner decision, see [decision log](decision-log.md)). This page records what the code does today, item by item, and what still needs work or manual verification.

Status key:

- **Met**: implemented in the code as described.
- **Partly met**: implemented for most of the app, with named exceptions.
- **Gap**: not met today; listed under [known gaps](#known-gaps).
- **Verify**: depends on runtime behaviour that must be checked by hand.

## Design approach

The map and globe are visual, pointer-first surfaces. Rather than make 249 map shapes individually focusable, Stamped gives every action a non-map route that works fully by keyboard and screen reader:

- The search combobox on the home map and globe (type, arrow keys, Enter) opens any place's detail sheet.
- The list at `/list` has labelled status toggles for every place.
- The swipe deck has keyboard shortcuts.

The map's accessible name says this: "World map. N countries visited. Use the search box or the list view to mark places with a keyboard."

## WCAG 2.1 AA checklist

### Perceivable

| Criterion | Status | Evidence in the code |
| --- | --- | --- |
| 1.1.1 Non-text content | Met | Map SVG and globe canvas have `role="img"` and descriptive `aria-label`s that include the count. Stamps have `role="img"` with "Place stamp, year". Decorative flags, icons and silhouettes are `aria-hidden`. The quiz flag is labelled "Flag to identify". The share preview has alt text. |
| 1.3.1 Info and relationships | Partly met | Headings per page (`h1` via `PageTitle`), landmarks (`header`, two labelled `nav`s, `main`, `footer`), labelled form fields, `role="group"` for status buttons with a label, `role="radiogroup"` for stars, `role="progressbar"` with values, definition lists for facts. Gap: the list and food passport use `role="tab"` buttons without `tabpanel`s or arrow-key handling. |
| 1.3.2 Meaningful sequence | Met | DOM order matches visual order; the detail sheet and dialogs are rendered after main content but are modal. |
| 1.3.3 Sensory characteristics | Met | Instructions name actions ("Drag the card right if you've been…", "Keyboard: arrow keys, L for lived, Z to undo"), not only shapes or positions. |
| 1.3.4 Orientation | Met | No orientation lock in the manifest or CSS. |
| 1.3.5 Identify input purpose | Met | Email field uses `type="email"` and `autocomplete="email"`. Other fields are not personal data. |
| 1.4.1 Use of colour | Partly met | Status buttons have text labels and a check mark when active. Want-to-go uses diagonal stripes on the flat map and a dashed outline on stamps. On the compare map, "only your friend" uses blue stripes. Gap: the globe and share image show want-to-go with opacity only. On the compare map, "both" (solid violet) and "only you" (solid red) differ by colour alone; the lists under the map give the same information as text. |
| 1.4.3 Contrast (minimum) | Partly met | Light: ink 14:1, secondary ink 6.9:1, visited red 4.7:1, green 6.7:1, blue 6.2:1 on paper; text on solid status colours 5.3:1 or more. Light `--gold` (`#8a6410`) is 4.8:1 on paper and 5.3:1 on cards. Dark: text on solid status colours uses `--on-accent` (`#12151f`), 5.4:1 or more; gold 8.5:1 on paper. Gap: the small bold "Earned" label on earned badges is gold on `--paper-2`, about 4.2:1 in the light theme. |
| 1.4.4 Resize text | Verify | Layout uses relative units and wraps; check at 200% zoom. |
| 1.4.5 Images of text | Met | Only the generated share image (a download) and logo wordmark. |
| 1.4.10 Reflow | Partly met | Single-column layouts at 320px; no horizontal page scroll (`overflow-x: clip`). The Year in review story scrolls horizontally by design. Verify the map toolbar at 320px. |
| 1.4.11 Non-text contrast | Partly met | Status colours against land are 3.8:1 or more in both themes; button borders use ink. The focus outline (`--want`) is 6.2:1 on light paper and 6.4:1 on dark paper. Gap: unfilled star outlines use `--line`, which is low contrast against cards. |
| 1.4.12 Text spacing | Verify | No fixed-height text containers except swipe cards (540px) and story cards (440px); check with a text-spacing bookmarklet. |
| 1.4.13 Content on hover or focus | Met | Hover only shows native `<title>` tooltips and the globe's "Hovering" panel; nothing appears that hides content. |

### Operable

| Criterion | Status | Evidence in the code |
| --- | --- | --- |
| 2.1.1 Keyboard | Partly met | Every action has a keyboard route: search combobox (Up, Down, Enter, Escape) on the map and globe; list status toggles; swipe deck keys (Right = visited, Up = want to go, Left = skip, L = lived, Z = undo); quiz keys 1 to 4 and Enter or Space; zoom buttons; native form controls everywhere else. Map shapes are not focusable by design. Scratch-off and globe rotation are pointer-only (the same results are available by keyboard elsewhere). |
| 2.1.2 No keyboard trap | Met | The detail sheet and share dialog keep Tab inside themselves while open (modal behaviour) and always close on Escape or the close button. Nothing else captures Tab. |
| 2.1.4 Character key shortcuts | Partly met | Single-key shortcuts (L, Z, arrows on `/swipe`; 1 to 4 on `/quiz`) are active only on those pages and ignored while typing in a field. They cannot be turned off or remapped. |
| 2.2.1 Timing adjustable | Met | No time limits. The quiz is untimed. |
| 2.2.2 Pause, stop, hide | Met | Globe auto-spin has a Spin toggle, stops on interaction and is off with reduced motion. Timeline replay has Pause. |
| 2.3.1 Three flashes | Met | No flashing content. |
| 2.4.1 Bypass blocks | Met | "Skip to content" link (`.sr-only-focusable`) as the first focusable element, targeting `#main`. |
| 2.4.2 Page titled | Met | Every route sets `metadata.title`, with the template "%s · Stamped". |
| 2.4.3 Focus order | Met | Logical DOM order. The `useDialog` hook (`src/lib/hooks.ts`), used by the detail sheet and the share dialog, moves focus to the dialog on open, wraps Tab and Shift+Tab between the first and last focusable elements, closes on Escape and returns focus to the element that was focused before. |
| 2.4.4 Link purpose | Met | Link text is descriptive ("Tick them off a list", "More about Japan"). |
| 2.4.5 Multiple ways | Met | Top or bottom nav, More menu, search, country guide index, sitemap. |
| 2.4.6 Headings and labels | Met | Descriptive headings and labels throughout. |
| 2.4.7 Focus visible | Met | Global `:focus-visible` outline: 3px `--want` blue, 2px offset (contrast in 1.4.11). |
| 2.5.1 Pointer gestures | Met | Swipe gestures have button equivalents; map pinch and drag have zoom buttons; globe drag has search and zoom buttons. |
| 2.5.2 Pointer cancellation | Met | Actions fire on click or pointer up (swipe decides on release; globe selects on pointer up only if the pointer did not move). Scratch-off marks on pointer down by design and is opt-in. |
| 2.5.3 Label in name | Met | Visible labels are contained in accessible names (for example list buttons "Been" are named "Visited: France"; the visible "Been" is a short form, so check with voice control). |
| 2.5.4 Motion actuation | Met | No device-motion input. |

### Understandable

| Criterion | Status | Evidence in the code |
| --- | --- | --- |
| 3.1.1 Language of page | Met | `<html lang="en">`. |
| 3.2.1 On focus | Met | Focus causes no navigation or context change (the share link input selects its text). |
| 3.2.2 On input | Met | Settings toggles and fields save in place; no unexpected navigation. Choosing a deck, month or year updates the current view only. |
| 3.2.3 Consistent navigation | Met | Same header, nav and More menu on every page. |
| 3.2.4 Consistent identification | Met | Status buttons, colours and labels are the same everywhere. |
| 3.3.1 Error identification | Met | Trip and compare errors use `role="alert"` with plain text ("Give the trip a name.", "That doesn't look like a Stamped share link."). Import and username errors use `role="status"`. |
| 3.3.2 Labels or instructions | Met | Every field has a visible or screen-reader label; hints explain formats (username rules, note purpose). |
| 3.3.3 Error suggestion | Met | Messages say how to fix the problem. |
| 3.3.4 Error prevention | Met | "Clear my map" and trip deletion need a second confirmation; export is offered before clearing. "Delete account data" also asks for a second press. |

### Robust

| Criterion | Status | Evidence in the code |
| --- | --- | --- |
| 4.1.1 Parsing | Met | React-generated markup; unique ids via `useId`. |
| 4.1.2 Name, role, value | Partly met | Toggles use `aria-pressed`; the menu button uses `aria-expanded` and `aria-controls`; the search is an ARIA 1.2 combobox (`aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"` and `option` with `aria-selected`); dialogs use `role="dialog"`, `aria-modal`, `aria-labelledby`; stars are radios with `aria-checked`; current nav item has `aria-current="page"`. Gap: the tab pattern noted under 1.3.1. |
| 4.1.3 Status messages | Partly met | `role="status"` for share messages, settings messages, quiz feedback and the sync badge. The header counter's accessible name updates with the count. Gap: the swipe deck does not announce the next card after an action. |

## Targets of at least 44px

The project rule is 44 by 44px for interactive targets (WCAG 2.5.5, AAA, adopted as a house rule).

| Control | Size | Status |
| --- | --- | --- |
| `.btn`, `.field`, status buttons (`md` and `sm`), sheet and dialog close buttons, map zoom buttons | at least 44px | Met |
| List row status buttons ("Been", "Want", "Lived") and place name buttons | 44px tall | Met |
| Rating stars | 44 by 44px | Met |
| Trip stop up, down and remove | 44 by 44px | Met |
| Map toolbar checkboxes (quick tap, scratch-off, US states and Canadian provinces) | 20px box inside a 44px-tall label | Met |
| Bottom nav items | at least 56px tall | Met |
| Swipe action buttons | 56px tall | Met |
| Chips (compare lists, timeline "new in" and "no year yet", island territories, country-page neighbours) | about 32 to 36px tall | Gap: meets the WCAG 2.2 AA minimum of 24px (2.5.8) but is below the 44px goal |
| Map shapes and dots | Vary with zoom | By design; use zoom, search or list |

## Reduced motion

`prefers-reduced-motion: reduce` turns off the stamp "thud" animation, forces `scroll-behavior: auto`, and stops the globe's auto-spin (`useReducedMotion`). Map fill (300ms), progress bar (500ms) and swipe card (0.18s) transitions still run; they are short and not essential, but should also be disabled (see gaps).

## Known gaps

1. **Small chips.** About 32 to 36px tall: above the WCAG 2.2 AA 24px minimum, below the 44px goal. See the table above.
2. **More menu outside click.** The More menu closes on Escape and when a link is chosen, but not when you click or tap outside it (minor).
3. **Want-to-go without a pattern** on the globe (55% opacity) and in the share image (about 40% opacity).
4. **"Earned" badge label** is small gold text on `--paper-2`, about 4.2:1 in the light theme.
5. **Unfilled star outlines** use `--line`, which is low contrast.
6. **Tabs without tab panels** in the list and food passport (the food passport tablist also lacks a label).
7. **Swipe deck announcements.** After an action, the new card is not announced.
8. **Transitions under reduced motion** (fills, progress bars, swipe card).
9. **Character shortcuts** on `/swipe` and `/quiz` cannot be turned off.

These are planned in the [roadmap](roadmap.md#accessibility).

## To verify manually

These depend on assistive technology and devices and have not been tested yet:

- **Screen-reader testing** with VoiceOver (macOS and iOS), NVDA (Windows) and TalkBack (Android): the combobox announcements, dialog announcements, the list's grouped status buttons, live regions, and the passport stamps.
- **Map paths are not individually focusable, by design.** Confirm the search, list and swipe routes are discoverable from the map's description and that nothing on the map is reachable only by pointer.
- **Flag emoji rendering.** Windows does not draw flag emoji (it shows two letters, for example "FR"). Flags are decorative everywhere except the flag quiz, which is therefore much harder or impossible on Windows. Check and consider image flags for the quiz.
- **Zoom to 200% and 400%** (reflow at 320 CSS px) on the map toolbar, list sticky filter bar and swipe deck.
- **Windows High Contrast / forced colours.** Map fills and status pills use inline colours that forced-colours mode may override.
- **Voice control** (Voice Control, Dragon): list buttons are visibly "Been/Want/Lived" but named "Visited: France" and so on.
- **Native share and download** behaviour with assistive technology on iOS and Android.

## Manual checks

A short pass for each release:

1. Tab from the top of `/`: skip link appears first and works.
2. Use only the keyboard to: search "Peru", open it, set Visited, add a year and a 4-star rating, close with Escape (focus returns to the search box).
3. On `/list`, mark three countries with the keyboard and confirm the pressed state is announced.
4. On `/swipe`, sort five cards with arrows, L and Z.
5. Open Share with the keyboard, press Tab repeatedly and check focus stays in the dialog, copy the link, close with Escape (focus returns to the Share button).
6. Open the More menu and close it with Escape.
7. Turn on reduced motion and check the stamp does not animate and the globe does not spin.
8. Repeat 2 and 3 with a screen reader.
9. Check light and dark mode contrast on any new component.
