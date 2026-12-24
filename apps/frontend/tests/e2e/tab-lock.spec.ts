import { expect, test, type Page } from '@playwright/test';
import { signUp } from './support/auth.js';

const blockedDialog = (page: Page) =>
	page.getByRole('dialog', { name: 'MyFit is open in another tab' });

test('a second tab is blocked until the first closes, then takes over', async ({ context }) => {
	const first = await context.newPage();
	const email = await signUp(first);

	const second = await context.newPage();
	await second.goto('/dashboard');
	await expect(blockedDialog(second)).toBeVisible();

	await first.close();
	await expect(second.getByRole('button', { name: new RegExp(email) })).toBeVisible();
	await expect(blockedDialog(second)).toBeHidden();
});

test('navigating between pages does not block the tab on its own lock', async ({ page }) => {
	await signUp(page);
	await page.goto('/login');
	await page.goto('/dashboard');
	await expect(blockedDialog(page)).toBeHidden();
	await expect(page).toHaveURL(/\/dashboard/);
});

test('without Web Locks every tab runs', async ({ context }) => {
	await context.addInitScript(() =>
		Object.defineProperty(navigator, 'locks', { value: undefined })
	);
	const first = await context.newPage();
	const email = await signUp(first);

	const second = await context.newPage();
	await second.goto('/dashboard');
	await expect(second.getByRole('button', { name: new RegExp(email) })).toBeVisible();
	await expect(blockedDialog(second)).toBeHidden();
});

test('Use here moves the app to this tab, and the other tab can take it back', async ({
	context
}) => {
	const first = await context.newPage();
	const email = await signUp(first);
	const account = new RegExp(email);

	const second = await context.newPage();
	await second.goto('/dashboard');
	await blockedDialog(second).getByRole('button', { name: 'Use here' }).click();
	await expect(second.getByRole('button', { name: account })).toBeVisible();
	await expect(blockedDialog(first)).toBeVisible();

	await blockedDialog(first).getByRole('button', { name: 'Use here' }).click();
	await expect(first.getByRole('button', { name: account })).toBeVisible();
	await expect(blockedDialog(second)).toBeVisible();
	await expect(blockedDialog(first)).toBeHidden();
});

test('a tab that took over is an ordinary tab after a reload', async ({ context }) => {
	const first = await context.newPage();
	await signUp(first);
	const second = await context.newPage();
	await second.goto('/dashboard');
	await blockedDialog(second).getByRole('button', { name: 'Use here' }).click();
	await expect(blockedDialog(first)).toBeVisible();

	// Taking over again must need another tap: opening a page never takes the app by itself.
	await blockedDialog(first).getByRole('button', { name: 'Use here' }).click();
	await expect(blockedDialog(second)).toBeVisible();
	await second.reload();
	await expect(blockedDialog(second)).toBeVisible();
	await expect(blockedDialog(first)).toBeHidden();
});
