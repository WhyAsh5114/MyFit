import { expect, test } from '@playwright/test';

test('the sample breakfast total follows the selected portions', async ({ page }) => {
	await page.goto('/');
	const oats = page.getByRole('button', { name: 'Rolled oats' });
	const total = page.locator('output');
	await expect(total).toContainText('0 kcal');
	await oats.click();
	await expect(total).toContainText('222 kcal');
	await page.getByRole('button', { name: 'Greek yogurt' }).click();
	await expect(total).toContainText('320 kcal');
	await oats.click();
	await expect(oats).toHaveAttribute('aria-pressed', 'false');
	await expect(total).toContainText('98 kcal');
});

test('the chat example follows the theme displayed on the page', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/');
	const preview = page.getByRole('figure').getByRole('img');
	await expect(preview).toHaveAttribute('src', /chat-en-light/);
	await page.evaluate(() => document.documentElement.classList.add('dark'));
	await expect(preview).toHaveAttribute('src', /chat-en-dark/);
	await page.evaluate(() => document.documentElement.classList.remove('dark'));
	await expect(preview).toHaveAttribute('src', /chat-en-light/);
});

test('the first paint uses the saved dark theme before the app starts', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.addInitScript(() => localStorage.setItem('mode-watcher-mode', 'dark'));
	await page.route('**/_app/immutable/entry/start*.js', (route) => route.abort());
	await page.goto('/');
	await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});
