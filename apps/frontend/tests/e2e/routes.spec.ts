import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';

// Build and type checks can't see a removed framework module that only throws when a route uses
// it, so every signed-in page has to open without an error.
test('every signed-in page opens without an error', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));

	await signUp(page);
	const date = new Date().toLocaleDateString('en-CA');
	const routes = [
		'/dashboard',
		'/chat',
		'/settings',
		'/docs',
		'/docs/first-day',
		'/account',
		`/food-diary/${date}`,
		`/food-diary/${date}/trend`,
		`/food-diary/${date}/add-food`,
		`/food-diary/${date}/add-food/manual`,
		'/food-diary/recipes',
		'/food-diary/recipes/new',
		`/food-diary/${date}/add-activity`,
		'/food-diary/goal',
		'/food-diary/goal/body',
		'/food-diary/goal/activity',
		'/food-diary/goal/weight-change',
		'/food-diary/goal/macros',
		'/food-diary/meals',
		'/privacy-policy',
		'/terms-of-service'
	];

	for (const route of routes) {
		await page.goto(route);
		await expect(page.getByText('Internal Error'), route).toHaveCount(0);
		await expect(page.locator('main, [data-sidebar="inset"]').first(), route).toBeVisible();
	}
	expect(errors).toEqual([]);
});

// Health Connect opens this copy in a web view that runs no scripts.
test('the plain privacy policy reads without JavaScript', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/privacy-policy/plain.html');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy policy');
	await expect(page.getByRole('heading', { name: 'Steps from your health app' })).toBeVisible();
	await expect(page.getByRole('link')).toHaveCount(0);
	await context.close();
});
