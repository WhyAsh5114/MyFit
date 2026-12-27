import { expect, test, type Page } from '@playwright/test';
import { signUp } from './support/auth.js';

const today = () => new Date().toLocaleDateString('en-CA');

const nutritionEditor = (page: Page) => page.getByRole('dialog', { name: 'Edit nutrition (100g)' });

const openNutritionEditor = (page: Page) =>
	page.getByRole('button', { name: 'Edit nutrition (100g)' }).click();

/** Fills in a toast whose slice weighs 30 g, counted in servings. */
async function fillToast(page: Page) {
	await page.goto(`/food-diary/${today()}/add-food/manual`);
	await page.getByLabel('Name').fill('Toast');

	// 100 kcal is all from 25 g of carbs, so the editor has nothing to warn about.
	const editor = nutritionEditor(page);
	await openNutritionEditor(page);
	await editor.getByLabel('Calories').fill('100');
	await editor.getByLabel('Carbs').fill('25');
	await editor.getByLabel('Fat', { exact: true }).fill('0');
	await editor.getByLabel('Protein').fill('0');
	await editor.getByLabel('Serving size').fill('1 slice');
	await editor.getByLabel('Serving quantity').fill('30');
	await editor.getByRole('button', { name: 'Done' }).click();
	await page.getByRole('button', { name: 'Unit' }).click();
	await page.getByRole('menuitem', { name: 'serving' }).click();
}

async function clearInEditor(page: Page, field: string) {
	const editor = nutritionEditor(page);
	await openNutritionEditor(page);
	await editor.getByLabel(field).fill('');
	await editor.getByRole('button', { name: 'Done' }).click();
}

async function logAmount(page: Page, amount: string) {
	await page.getByLabel('Quantity', { exact: true }).fill(amount);
	await page.getByRole('button', { name: 'Log food' }).click();
	await expect(page).toHaveURL(new RegExp(`${today()}$`));
	return page.getByRole('link', { name: /Toast/ });
}

test('a food is still counted in servings after its serving loses its name', async ({ page }) => {
	await signUp(page);
	await fillToast(page);
	await clearInEditor(page, 'Serving size');

	await expect(page.getByRole('button', { name: 'Unit' })).toHaveText('serving');
	await expect(page.getByText('1 serving = 30 g')).toBeVisible();

	// 2 servings are 60 g, so 60 kcal.
	const entry = await logAmount(page, '2');
	await expect(entry).toContainText('2 • serving');
	await expect(entry).toContainText('60');
});

test('a food is counted in grams after its serving loses its weight', async ({ page }) => {
	await signUp(page);
	await fillToast(page);
	await clearInEditor(page, 'Serving quantity');

	await expect(page.getByRole('button', { name: 'Unit' })).toHaveCount(0);

	const entry = await logAmount(page, '50');
	await expect(entry).toContainText('50 g');
});

test('an amount that is cleared again is asked for, not saved', async ({ page }) => {
	await signUp(page);
	await fillToast(page);
	const quantity = page.getByLabel('Quantity', { exact: true });
	await quantity.fill('2');
	await quantity.fill('');
	await page.getByRole('button', { name: 'Log food' }).click();

	await expect(page.getByText('Required', { exact: true })).toBeVisible();
	await expect(page).toHaveURL(/add-food\/manual$/);
	// The form puts the rejected values back, then focuses the first error. Typing before that is lost.
	await expect(quantity).toBeFocused();

	// The same holds when a saved entry is edited. Typed key by key: "1." is not a number yet.
	await quantity.pressSequentially('1.5');
	await expect(quantity).toHaveValue('1.5');
	await page.getByRole('button', { name: 'Log food' }).click();
	await page.getByRole('link', { name: /Toast/ }).click();
	await expect(page).toHaveURL(/edit-food/);
	await expect(quantity).toHaveValue('1.5');
	await quantity.fill('');
	await page.locator('button[type=submit]').click();

	await expect(page.getByText('Required', { exact: true })).toBeVisible();
	await expect(page).toHaveURL(/edit-food/);
});

test('the diary shows an amount in the unit it was logged in', async ({ page }) => {
	await signUp(page);
	await fillToast(page);
	await page.getByRole('button', { name: 'Unit' }).click();
	await page.getByRole('menuitem', { name: 'g', exact: true }).click();

	const entry = await logAmount(page, '45');
	await expect(entry).toContainText('45 g');

	// The same amount in servings: a slice weighs 30 g.
	await entry.click();
	await page.getByRole('button', { name: 'Unit' }).click();
	await page.getByRole('menuitem', { name: 'serving' }).click();
	await page.locator('button[type=submit]').click();
	await expect(entry).toContainText('1.5 • 1 slice');
});

test('a food entry that no longer exists offers to add one by hand', async ({ page }) => {
	await signUp(page);
	await page.goto(`/food-diary/${today()}/edit-food/${crypto.randomUUID()}`);
	await page.getByRole('link', { name: 'Add manually' }).click();

	await expect(page).toHaveURL(new RegExp(`${today()}/add-food/manual$`));
});

test('a food from the history is logged again at a new amount', async ({ page }) => {
	await signUp(page);
	await fillToast(page);
	const entries = await logAmount(page, '1');

	await page.goto(`/food-diary/${today()}/add-food`);
	await page.getByRole('link', { name: /^Toast/ }).click();
	await expect(page).toHaveURL(/add-food\/history\//);
	await logAmount(page, '2');

	await expect(entries).toHaveCount(2);
	await expect(entries.filter({ hasText: '2 • 1 slice' })).toHaveCount(1);
});
