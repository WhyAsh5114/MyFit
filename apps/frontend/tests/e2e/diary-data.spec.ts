import { expect, test, type Page } from '@playwright/test';
import {
	API,
	clickLogout,
	newEmail,
	setUpName,
	signIn,
	signUp,
	syncNow,
	waitForNameSynced
} from './support/auth.js';
import { openChat } from './support/chat.js';
import { day, openGroup } from './support/diary.js';
import { WEB } from './support/env.js';

const CORS = {
	'access-control-allow-origin': WEB,
	'access-control-allow-credentials': 'true',
	'access-control-allow-headers': 'content-type',
	'access-control-allow-methods': 'POST, OPTIONS'
};
const yogurt = {
	name: 'Greek yogurt',
	quantityG: 150,
	energyKcal_100g: 65,
	carbohydratesG_100g: 4,
	fatG_100g: 0.4,
	proteinsG_100g: 10
};

/** Logs the yogurt through the chat, whose reply is a canned food card instead of the model. */
async function logYogurt(page: Page) {
	const chunks = [
		{ type: 'start' },
		{ type: 'start-step' },
		{ type: 'tool-input-available', toolCallId: 'f', toolName: 'createFoodEntry', input: yogurt },
		{ type: 'finish-step' },
		{ type: 'finish' }
	];
	await page.route(`${API}/api/chat`, (route) => {
		if (route.request().method() === 'OPTIONS')
			return route.fulfill({ status: 204, headers: CORS });
		return route.fulfill({
			status: 200,
			headers: {
				...CORS,
				'content-type': 'text/event-stream',
				'x-vercel-ai-ui-message-stream': 'v1'
			},
			body: [
				...chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`),
				'data: [DONE]\n\n'
			].join('')
		});
	});
	await openChat(page);
	await page.getByPlaceholder('Tell me what you ate...').fill('I ate yogurt');
	await page.getByRole('button', { name: 'Send' }).click();
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await page.getByText('Logged').waitFor();
}

test('a pull from another device updates the open diary without a reload', async ({ browser }) => {
	// Two sign-ins and a wait for the sync worker take most of the default 30 seconds.
	test.slow();
	const email = newEmail();
	const first = await browser.newContext();
	const firstPage = await first.newPage();
	await signUp(firstPage, email);
	await firstPage.goto(`/food-diary/${day()}`);
	await expect(firstPage.getByText('Today', { exact: true })).toBeVisible();
	await expect(firstPage.getByRole('button', { name: /^No meal/ })).toHaveCount(0);

	// Without the name, the second device would open onboarding.
	await waitForNameSynced(firstPage);
	const second = await browser.newContext();
	const secondPage = await second.newPage();
	await signIn(secondPage, email);
	await expect(secondPage).toHaveURL(/dashboard/);
	await logYogurt(secondPage);

	// A pull reruns the page's `load`.
	await expect(async () => {
		await syncNow(secondPage);
		await syncNow(firstPage);
		await expect(firstPage.getByRole('button', { name: /^No meal/ })).toBeVisible({
			timeout: 1000
		});
	}).toPass({ timeout: 60_000 });
	await openGroup(firstPage, 'No meal');
	await expect(firstPage.getByText('Greek yogurt')).toBeVisible();
	await first.close();
	await second.close();
});

test('cold starts, day changes, deletes and account switches show the right data', async ({
	page
}) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));

	const email = await signUp(page);
	await logYogurt(page);

	await page.goto(`/food-diary/${day()}`);
	await openGroup(page, 'No meal');
	await expect(page.getByText('Greek yogurt')).toBeVisible();
	await page.reload();
	await openGroup(page, 'No meal');
	await expect(page.getByText('Greek yogurt')).toBeVisible();

	await page.getByRole('button', { name: 'Next day' }).click();
	await expect(page).toHaveURL(new RegExp(`${day(1)}$`));
	await expect(page.getByText('Tomorrow', { exact: true })).toBeVisible();
	await expect(page.getByText('Greek yogurt')).toHaveCount(0);
	await page.getByRole('button', { name: 'Previous day' }).click();
	await expect(page).toHaveURL(new RegExp(`${day()}$`));
	await expect(page.getByText('Greek yogurt')).toBeVisible();

	await page.getByText('Greek yogurt').click();
	await page.getByRole('button', { name: 'Delete entry' }).click();
	await expect(page).toHaveURL(new RegExp(`${day()}$`));
	await expect(page.getByText('Greek yogurt')).toHaveCount(0);

	// Another account on the same browser must not see the first one's entries.
	await logYogurt(page);
	await clickLogout(page, email);
	await expect(page).toHaveURL(/\/login/);
	await signIn(page, newEmail());
	await setUpName(page);
	await page.goto(`/food-diary/${day()}`);
	await expect(page.getByText('Today', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: /^No meal/ })).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('the bare diary and edit routes go straight to the day', async ({ page }) => {
	await signUp(page);
	await page.goto('/food-diary');
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day()}$`));
	await page.goto(`/food-diary/${day(1)}/edit-food`);
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day(1)}$`));
	await expect(page.getByText('Tomorrow', { exact: true })).toBeVisible();
});

test('a food from your history logs again in one tap, and opens with its last amount', async ({
	page
}) => {
	await signUp(page, newEmail());
	await logYogurt(page);

	await page.goto(`/food-diary/${day()}/add-food`);
	await expect(page.getByText('Your foods')).toBeVisible();
	await page.getByRole('link', { name: /Greek yogurt/ }).click();
	await expect(page).toHaveURL(/add-food\/history\//);
	await expect(page.getByText('Greek yogurt')).toBeVisible();
	await page.goBack();

	await page.getByRole('button', { name: 'Log Greek yogurt again' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day()}$`));
	await expect(page.getByText('Greek yogurt')).toHaveCount(2);
});

test('a scanned food opens for the meal the scan started from', async ({ page }) => {
	await page.route(`${API}/api/nutrition-data/code/*`, (route) =>
		route.fulfill({
			status: 200,
			headers: { ...CORS, 'content-type': 'application/json' },
			body: JSON.stringify([{ id: 'scanned-food', code: '8901234567890', name: 'Muesli' }])
		})
	);
	await signUp(page, newEmail());

	await page.goto(`/food-diary/${day()}/add-food`);
	await page.getByRole('button', { name: 'No meal' }).click();
	await page.getByRole('menuitem', { name: 'Lunch' }).click();
	await expect(page).toHaveURL(/meal-id=/);
	const mealId = new URL(page.url()).searchParams.get('meal-id');

	await page.getByRole('link', { name: 'Scan barcode' }).click();
	await page.getByPlaceholder('Enter code manually').fill('8901234567890');
	await page.getByPlaceholder('Enter code manually').press('Enter');
	await expect(page).toHaveURL(new RegExp(`/add-food/scanned-food\\?.*meal-id=${mealId}`));
});
