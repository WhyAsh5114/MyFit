import { expect, test } from '@playwright/test';
import { newEmail, signIn } from './support/auth.js';

test('the docs open without an account', async ({ page }) => {
	await page.goto('/docs');
	await page.getByRole('link', { name: /^Calculations/ }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Calculations' })).toBeVisible();
	// The worked example: 1,854 at rest + 282 for steps + 16 for digestion − 275 a day.
	await expect(page.getByRole('row', { name: /^Calorie goal/ })).toContainText('1,877 kcal');
});

// Pages scroll inside the app shell, which stays mounted, so the browser's own reset doesn't apply.
test('a link opens the next page at the top, and Back returns to the old position', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/docs/calculations');
	const viewport = page.locator('[data-slot="scroll-area-viewport"]');
	const scrollTop = () => viewport.evaluate((node) => Math.round(node.scrollTop));

	const next = page.getByRole('link', { name: /^How to set your calorie goal/ });
	await next.scrollIntoViewIfNeeded();
	const before = await scrollTop();
	expect(before).toBeGreaterThan(1000);

	// Opening the sidebar adds a history entry, but the page stays where it is.
	await page.getByRole('button', { name: 'Menu' }).click();
	await expect(page.getByRole('dialog')).toBeVisible();
	expect(await scrollTop()).toBe(before);
	await page.goBack();
	await expect(page.getByRole('dialog')).toBeHidden();
	expect(await scrollTop()).toBe(before);

	await next.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to set your calorie goal');
	await expect.poll(scrollTop).toBe(0);

	await page.goBack();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Calculations');
	await expect.poll(scrollTop).toBe(before);
});

// Follows docs/first-day step by step, so the tutorial can't promise something the app doesn't do.
test('the first-day tutorial works as written', async ({ page }) => {
	// Set a calorie goal.
	await signIn(page, newEmail());
	await page.getByLabel('Name').fill('E2E User');
	await page.getByText('Male', { exact: true }).click();
	await page.getByRole('button', { name: 'Start' }).click();
	const next = page.getByRole('button', { name: 'Next' });
	for (const [measure, value] of [
		['Weight', '80'],
		['Height', '180'],
		['Age', '30']
	]) {
		await page.getByRole('textbox', { name: measure }).fill(value);
		await next.click();
	}
	await page.getByText('Only what I log').click();
	await next.click();
	await page.getByText('Stay', { exact: true }).click();
	await next.click();
	await page.getByText('Balanced').click();
	await page.getByRole('button', { name: 'Open diary' }).click();
	await expect(page.getByText('kcal left')).toBeVisible();

	// Log a food.
	const addToBreakfast = page.getByRole('link', { name: 'Add food to Breakfast' });
	const breakfast = page.getByRole('button', { name: /^Breakfast/ });
	await addToBreakfast.click();
	await page.getByRole('link', { name: 'Add manually' }).click();
	await page.getByLabel('Product name').fill('Rolled oats');
	await page.getByLabel('Quantity').fill('60');
	await page.getByRole('button', { name: /^Edit nutrition/ }).click();
	const nutrition = page.getByRole('dialog');
	await nutrition.getByLabel('Calories').fill('370');
	await nutrition.getByLabel('Carbs').fill('62');
	await nutrition.getByLabel('Fat', { exact: true }).fill('7');
	await nutrition.getByLabel('Protein').fill('13');
	await nutrition.getByRole('button', { name: 'Done' }).click();
	await page.getByRole('button', { name: 'Log food' }).click();
	await expect(breakfast).toContainText('222 kcal');

	// Log it again in one tap.
	await addToBreakfast.click();
	await expect(page.getByRole('heading', { name: 'Your foods' })).toBeVisible();
	await page.getByRole('button', { name: 'Log Rolled oats again' }).click();
	await expect(breakfast).toContainText('444 kcal');

	// Remove an entry.
	await page
		.getByRole('link', { name: /^Rolled oats/ })
		.first()
		.click();
	await page.getByRole('button', { name: 'Delete entry' }).click();
	await expect(breakfast).toContainText('222 kcal');

	// See where the goal comes from.
	await page.getByRole('button', { name: 'Calorie goal breakdown' }).click();
	await expect(page.getByRole('dialog').getByText('+20 kcal')).toBeVisible();
});
