# Run the tests and screenshots

Which test to write is in [Testing](../reference/testing.md). This page is how to run each suite.

## Everything fast

```bash
pnpm verify
```

It checks formatting (oxfmt), then runs ESLint, the type checks and the frontend unit tests at the same time. Turbo skips each part whose files haven't changed since it last passed. The `source` task in `turbo.json` runs nothing: it makes a cached test result also depend on the code of the packages the frontend imports.

Three choices keep it fast. Don't undo them by accident:

- **ESLint runs without type information.** With it, ESLint rebuilds the TypeScript program for every component and takes about a minute. Two Svelte rules are off for that reason: `svelte/no-unused-props` and `svelte/no-navigation-without-resolve`. CI runs them with `pnpm lint:types`; run it yourself when you change props or links and want the answer sooner.
- **Icons are imported one file at a time** (`@lucide/svelte/icons/plus`). The package's index loads all of its icons into every test that reaches it. ESLint enforces this.
- **The packages use TypeScript 7** and the repository root keeps TypeScript 6, because ESLint's TypeScript support doesn't cover 7 yet. That's also why `lint:types` runs from the root. svelte-check still calls its TypeScript 7 mode experimental: if a type error looks wrong, compare with an editor before working around it.

## Unit tests

```bash
pnpm --filter @myfit/frontend test     # Vitest, tests/**/*.test.ts
```

They need nothing running. IndexedDB comes from `fake-indexeddb`.

## API tests

They need a migrated Postgres database. See [Run the API tests](../../apps/api/docs/testing.md).

## End-to-end tests

The Playwright specs in `apps/frontend/tests/e2e` run against the production build, a real API and Postgres. Playwright starts a mail stub (in place of Resend, so tests read sign-in codes without sending email), the API (needs `bun`) and the build itself. Turbo reuses the last build when the code hasn't changed.

1. Start Postgres and apply the migrations:

   ```bash
   docker run -d -p 5432:5432 -e POSTGRES_USER=myfit -e POSTGRES_PASSWORD=password -e POSTGRES_DB=myfit postgres:16-alpine
   DATABASE_URL=postgresql://myfit:password@localhost:5432/myfit pnpm --filter @myfit/shared db:migrate
   ```

2. Install the browser once: `pnpm --filter @myfit/frontend exec playwright install chromium`.
3. Run them: `pnpm --filter @myfit/frontend test:e2e`.

Set `TEST_DATABASE_URL` to use another database. The whole suite takes about a minute; name a spec to run part of it (`test:e2e goal`), and add `--trace=retain-on-failure` to record what a failing test did.

The suite uses its own ports (API 3002, mail stub 4011, app 4373), so it can run beside `pnpm dev`. It fails if one is taken instead of using the server it finds there.

## Screenshots

Two commands: `pnpm screenshots` makes new images, and `pnpm screenshots:serve` shows the ones you have.

`pnpm --filter @myfit/frontend screenshots` captures every screen of the built app in light and dark at 390 × 844 and checks tap targets. It starts its own mail stub, API (ports 3001 and 4010) and production build on port 4273, so it can run beside `pnpm dev`.

It needs a Postgres server. It creates a disposable database, applies the migrations and seeds a few foods for search. The default is the dev container's server:

```bash
pnpm screenshots                                                       # postgresql://postgres:postgres@localhost:5432/myfit_screenshots
SCREENSHOT_DATABASE_URL=postgresql://user:pass@host:5432/name pnpm screenshots
SCREENSHOT_FORMAT=png pnpm screenshots                                 # lossless images instead of JPEG
```

Output goes to `apps/frontend/screenshots/` (ignored by git): `light/` and `dark/` images, a `tap-targets.txt` per theme, and `manifest.json`, which lists the screens.

To browse them, serve the last capture as a canvas with one row of screens per area. It only reads `screenshots/`, needs nothing else running, and shows a new capture when you reload:

```bash
pnpm screenshots:serve                     # http://localhost:4280
SCREENSHOT_PORT=5000 pnpm screenshots:serve
```

On the canvas, drag or scroll to pan, and hold Ctrl or ⌘ while scrolling (or pinch) to zoom. Light, Dark and Both switch the theme of the screens, and the area menu jumps to a row. Click a screen to enlarge it, then use the arrow keys to step through them.

Chat replies are scripted, and the camera screen shows the headless browser's no-camera state. To add a screen, add a `shot(...)` call in `tests/screenshots/screens.spec.ts`.
