import type { Page } from '@playwright/test';

/**
 * Makes the page a phone app whose health app gives `steps` for every day, or refuses until access
 * is asked for. It stands in for Capacitor's native bridge, so the app and its plugin code are real.
 * Call it before opening a page, and again to start later pages differently; `setSteps` changes the count afterwards.
 */
export async function fakeHealth(page: Page, steps: number, { allowed = true } = {}) {
	await page.addInitScript(
		({ steps, allowed }) => {
			const health = { steps, allowed };
			const access = ({ read }: { read: string[] }) => ({
				readAuthorized: health.allowed ? read : [],
				readDenied: health.allowed ? [] : read,
				writeAuthorized: [],
				writeDenied: []
			});
			const methods: Record<string, (options: { read: string[] }) => unknown> = {
				isAvailable: () => ({ available: true }),
				checkAuthorization: access,
				requestAuthorization: (options) => {
					health.allowed = true;
					return access(options);
				},
				readSamples: () => {
					if (!health.allowed) throw new Error('No permission');
					return { samples: health.steps ? [{ value: health.steps }] : [] };
				}
			};
			Object.assign(window, {
				fakeHealth: health,
				CapacitorCustomPlatform: { name: 'android', plugins: {} },
				Capacitor: {
					PluginHeaders: [
						{
							name: 'Health',
							methods: Object.keys(methods).map((name) => ({ name, rtype: 'promise' }))
						}
					],
					nativePromise: async (_plugin: string, method: string, options: { read: string[] }) =>
						methods[method](options)
				}
			});
		},
		{ steps, allowed }
	);
}

/** Changes what the fake health app counts on the open page. */
export const setSteps = (page: Page, steps: number) =>
	page.evaluate((steps) => {
		(window as unknown as { fakeHealth: { steps: number } }).fakeHealth.steps = steps;
	}, steps);
