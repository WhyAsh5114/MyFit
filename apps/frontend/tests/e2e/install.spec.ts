import { expect, test } from '@playwright/test';

// Headless Chrome reports every page as installable, so this checks the requirements themselves:
// https://web.dev/articles/install-criteria
test('the manifest has what Chrome needs to install the app', async ({ page, request }) => {
	await page.goto('/login');
	const href = await page.locator('link[rel="manifest"]').getAttribute('href');
	const manifest = await (await request.get(href ?? '')).json();
	expect(manifest).toMatchObject({
		id: '/',
		name: 'MyFit',
		start_url: '/dashboard',
		display: 'standalone',
		icons: expect.arrayContaining([
			expect.objectContaining({ src: '/icons/icon-192.png', sizes: '192x192', purpose: 'any' }),
			expect.objectContaining({ src: '/icons/icon-512.png', sizes: '512x512', purpose: 'any' })
		])
	});

	// The test server answers a missing file with the app shell, so check the type too.
	const small = await request.get('/icons/icon-192.png');
	expect(small.headers()['content-type']).toBe('image/png');
	const large = await request.get('/icons/icon-512.png');
	expect(large.headers()['content-type']).toBe('image/png');
});

test('iOS gets an opaque Home Screen icon', async ({ page, request }) => {
	await page.goto('/login');
	const href = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
	const icon = await request.get(href ?? '');
	expect(icon.headers()['content-type']).toBe('image/png');
	// Byte 25 of a PNG is its color type: 2 is RGB and 3 is a palette, both without alpha.
	expect([2, 3]).toContain((await icon.body())[25]);
});

test('the status bar color follows the theme chosen in the app, not the device', async ({
	page
}) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/login');
	const color = page.locator('meta[name="theme-color"]').first();
	await expect(color).toHaveAttribute('content', '#f5f5f5');

	await page.evaluate(() => localStorage.setItem('mode-watcher-mode', 'dark'));
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Login to your account' })).toBeVisible();
	await expect(color).toHaveAttribute('content', '#0a0a0a');
});

test('the landing page shows how to install on both kinds of phone', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'iPhone and iPad' })).toBeVisible();
	await expect(page.getByText('Tap Add to Home Screen, then Add.')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Android' })).toBeVisible();
	await expect(page.getByText('Tap Install app or Add to Home screen')).toBeVisible();
});
