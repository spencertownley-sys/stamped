# Contributing to Stamped

Thanks for helping. Stamped is a small Next.js app with no backend of its own, so most changes can be made and tested entirely on your machine.

## Setup

1. Install Node.js 22.
2. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

   `.npmrc` sets `legacy-peer-deps=true`, which the dependency tree needs. In CI the equivalent is `npm ci --legacy-peer-deps`.
3. Start the dev server:

   ```bash
   npm run dev
   ```

   The app runs at http://localhost:3000 with no environment variables. To try accounts or analytics locally, copy `.env.example` to `.env.local` and fill it in (see [docs/deployment.md](docs/deployment.md)).
4. For end-to-end tests, install Chromium once with `npx playwright install chromium`, or point `PW_CHROMIUM_PATH` at an existing Chromium executable.

Read [AGENTS.md](AGENTS.md) before changing framework code: this project uses Next.js 16, whose APIs and conventions differ from older versions. The bundled guides are in `node_modules/next/dist/docs/`.

## Before you open a pull request

Run the same checks as CI (`.github/workflows/ci.yml`):

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run e2e        # needs the build; serves it on port 3200
```

Also:

- Try your change on a phone-width window and on desktop, in light and dark mode.
- Use only the keyboard for anything interactive you added (see the [manual checks](docs/accessibility.md#manual-checks)).
- Add or update unit tests in `src/lib/*.test.ts` for logic, and an e2e test in `e2e/` for a new user flow.
- Update the relevant page in `docs/` and add a line to [CHANGELOG.md](CHANGELOG.md) under "Unreleased".

## Code style

These follow the existing code. There is no Prettier config; match the surrounding style (double quotes, semicolons, two-space indentation, trailing commas).

### Structure

- Routes in `src/app/<route>/page.tsx` are thin server components that export `metadata` and render one client component from `src/components/`.
- Put calculations in `src/lib/` as pure functions (most belong in `stats.ts`), not in components, and test them.
- Import with the `@/` alias (`@/lib/store`, `@/components/ui`).
- Client components start with `"use client"`.

### State

- All persisted data goes through actions in `src/lib/store.ts`. Every action must set `updatedAt`, because sync depends on it.
- The persisted shape is `AppData` in `src/lib/types.ts`, stored under `localStorage` key `stamped:v1`. Entry fields use one-letter keys to keep storage and share links small. Do not rename or remove persisted fields without adding a zustand `persist` `version` and `migrate`.
- UI-only state that several components share (open detail sheet, share dialog) goes in `useUi` in `src/lib/hooks.ts`, not the persisted store.

### Rendering and prerendering

Cache Components is on, so every route is prerendered at build time:

- Read store data only after `useHydrated()` is true; render a neutral state before that.
- Use `useToday()` instead of `new Date()` in render, so the build date is not baked into pages.
- Wrap components that call `usePathname()`, `useParams()` or other request-time hooks in `<Suspense>`.
- Use `useHash()` for the URL fragment.
- Touch `window`, `localStorage`, `matchMedia` or canvas only in effects, event handlers or `useSyncExternalStore` snapshots.

### Styling

- Tailwind utilities with the design tokens (`bg-paper`, `text-ink-2`, `border-line`, `text-visited`, `text-on-accent`…) and the component classes in `src/app/globals.css` (`.paper-card`, `.btn`, `.btn-primary`, `.btn-quiet`, `.field`, `.label`, `.stamp-text`, `.tnum`). Don't hard-code colours; the share image renderer is the one exception because its output must look the same in every theme.
- Check new colour pairs in both light and dark mode. See [docs/design-system.md](docs/design-system.md).

### Accessibility

- Interactive targets at least 44px (`.btn`, `.field`, `min-h-11` or `h-11 w-11`).
- Modal dialogs use `useDialog` from `src/lib/hooks.ts` (focus on open, Tab trapped, Escape closes, focus restored).
- Toggle buttons use `aria-pressed`; groups get a `role="group"` and `aria-label`; status messages use `role="status"`; errors use `role="alert"`.
- Never rely on colour alone; pair it with text, a pattern or an icon.
- Decorative emoji and icons get `aria-hidden`.
- Anything that can be done on the map must also be possible from search, the list or the swipe deck.
- Respect `prefers-reduced-motion` for new animation (`useReducedMotion()` or the CSS media query).

### Copy

- Plain English, sentence case, short sentences, "you" for the reader. No emoji in UI text (flags in place data are fine).
- Say what will happen ("Saving marks every stop as visited").

### Privacy

- Do not send personal data anywhere new. Share links carry only names, home country and the three status lists.
- `track()` events must never include country lists, notes or names.
- Status changes are tracked once, in the store's `setStatus` (`mark` with `{ status }`). Don't add `mark` calls in components; route new marking UI through store actions instead.

## Changing the data

The place catalogue and map outlines are generated; don't edit `src/data/places.json` or `public/geo/*.json` by hand.

1. Edit the inputs:
   - `data-src/country-extras.json` for rarity, dish, best months and facts (keyed by ISO alpha-3 id).
   - `scripts/build-data.mjs` for which places count as countries (`EXTRA_SOVEREIGN`), territory parents (`PARENT`), dropped places (`DROP`) or unnamed shapes (`NAMED_GEOMS`).
2. Run `npm run data` and read its summary (counts, dots, file sizes, missing extras).
3. Run `npm test`. The catalogue and map geometry tests must pass.
4. If `public/geo/` changed, bump `VERSION` in `public/sw.js`.
5. Commit the inputs and the generated files together.

Avoid changing place ids or slugs: saved maps, share links and country page URLs depend on them. See [docs/data-sources.md](docs/data-sources.md).

Licensing: `src/data/places.json` is derived from world-countries and is licensed under the ODbL 1.0, separately from the MIT-licensed code. Keep the attribution on the About page and in `scripts/build-data.mjs`. Natural Earth outlines are public domain.

## Reporting problems

Open an issue on GitHub with what you did, what you expected, what happened, and the browser and device. Do not include anything from your own map you would not want public.

## Licence

By contributing, you agree that your code contributions are licensed under the [MIT licence](LICENSE). Contributions to the generated place data fall under the ODbL 1.0 with the rest of that database.
