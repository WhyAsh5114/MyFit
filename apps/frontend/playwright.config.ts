import { defineConfig, devices } from '@playwright/test';
import { API, MAIL, WEB } from './tests/e2e/support/env.js';

const DATABASE_URL =
	process.env.TEST_DATABASE_URL ?? 'postgresql://myfit:password@localhost:5432/myfit';

// The diary day is the device's local day, so the suite runs away from UTC, where a day-boundary bug
// would hide. The test runner and the servers share the zone, so a spec's `new Date()` agrees with
// the browser's.
const TIMEZONE = 'America/New_York';
process.env.TZ = TIMEZONE;

/**
 * Runs the built app against a real API and Postgres. The API's mail provider points at a stub
 * that records sign-in codes, so tests log in without sending email or changing production code.
 * It always starts its own servers: a reused one could be a dev API with real mail and data.
 * Apply the migrations first: `DATABASE_URL=<url> pnpm --filter @myfit/shared db:migrate`.
 */
export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: true,
	// Sign-in, sync and logout each make several round trips, and workers share one API.
	expect: { timeout: 15_000 },
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'list' : 'html',
	use: {
		baseURL: WEB,
		locale: 'en-US',
		timezoneId: TIMEZONE,
		// Recording every test takes a third of the suite's CPU. A failure still saves the page's content;
		// add `--trace=retain-on-failure` to record a local run.
		trace: process.env.CI ? 'retain-on-failure' : 'off',
		// Every test starts with an empty cache, so each one would download the whole app for the
		// service worker. The tests about offline use and updates allow it. It also means the rest
		// check that the app runs in a browser that refuses to register one.
		serviceWorkers: 'block'
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: [
		{
			command: 'node tests/e2e/support/mail-stub.ts',
			url: `${MAIL}/health`,
			reuseExistingServer: false,
			env: { PORT: new URL(MAIL).port }
		},
		{
			command: 'bun run src/index.ts',
			cwd: '../api',
			url: `${API}/api/health`,
			reuseExistingServer: false,
			env: {
				PORT: new URL(API).port,
				DATABASE_URL,
				TRUSTED_ORIGINS: JSON.stringify([WEB]),
				BETTER_AUTH_SECRET: 'e2e-secret-e2e-secret-e2e-secret-0123',
				BETTER_AUTH_URL: API,
				RESEND_API_KEY: 're_e2e',
				RESEND_BASE_URL: MAIL
			}
		},
		{
			// Turbo skips the build when neither the code nor the addresses changed.
			command: 'pnpm turbo run build && node tests/e2e/support/static-server.ts',
			url: WEB,
			reuseExistingServer: false,
			timeout: 180_000,
			env: {
				PORT: new URL(WEB).port,
				PUBLIC_API_URL: API,
				PUBLIC_POSTHOG_KEY: 'e2e',
				PUBLIC_POSTHOG_HOST: MAIL
			}
		}
	]
});
