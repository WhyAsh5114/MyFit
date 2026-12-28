import { expect, test, type Page } from '@playwright/test';
import { API, newEmail, setUpName, signIn } from './support/auth.js';
import { openChat } from './support/chat.js';
import { WEB } from './support/env.js';
import { collectAnalytics, type AnalyticsEvent } from './support/posthog.js';

const NAME = 'Zephyrine Quill';
const FOOD = 'Greek yogurt';
const ACTIVITY = 'Capoeira';
const SEARCH = 'quinoa';
const MESSAGE = 'pistachio kulfi';

/** The smallest PNG, as a photo to attach. */
const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
	'base64'
);

const userId = (page: Page) =>
	page.evaluate(
		async (api) =>
			(await (await fetch(`${api}/api/auth/get-session`, { credentials: 'include' })).json()).user
				.id as string,
		API
	);

const named = (events: AnalyticsEvent[], name: string) =>
	events.filter(({ event }) => event === name);

/** Where `text` shows up in what was sent, with some context, so a failure names the leak. */
function leaks(events: AnalyticsEvent[], text: string) {
	return events.flatMap((event) => {
		const json = JSON.stringify(event);
		const at = json.toLowerCase().indexOf(text.toLowerCase());
		return at < 0 ? [] : [`${event.event}: ${json.slice(Math.max(0, at - 120), at + 60)}`];
	});
}

test('analytics follow a person by id and never see their food, words, photos or email', async ({
	page,
	context
}) => {
	// It waits for PostHog's batches at each step, which takes most of the default 30 seconds.
	test.slow();
	const events = await collectAnalytics(context);
	// What is still queued when a page unloads leaves as a beacon, whose body Playwright can't read,
	// so each step waits for its event before the next full page load.
	const sent = (name: string, count = 1) =>
		expect.poll(() => named(events, name).length, name).toBeGreaterThanOrEqual(count);

	await context.route(`${API}/api/chat/images`, (route) =>
		route.fulfill({
			status: 201,
			headers: {
				'access-control-allow-origin': WEB,
				'access-control-allow-credentials': 'true'
			},
			json: { id: crypto.randomUUID() }
		})
	);

	const email = newEmail();
	await signIn(page, email);
	await setUpName(page, NAME);
	const id = await userId(page);
	await sent('user_signed_up');
	await sent('onboarding_completed');
	const today = new Date().toLocaleDateString('en-CA');

	await page.goto(`/food-diary/${today}/add-food/manual`);
	await page.getByLabel('Product name').fill(FOOD);
	await page.getByLabel('Quantity').fill('150');
	await page.getByRole('button', { name: /^Edit nutrition/ }).click();
	const nutrition = page.getByRole('dialog');
	for (const [index, amount] of ['65', '4', '1', '10'].entries())
		await nutrition.getByRole('spinbutton').nth(index).fill(amount);
	await page.keyboard.press('Escape');
	await expect(nutrition).toHaveCount(0);
	await page.getByRole('button', { name: 'Log food' }).click();
	await expect(page).toHaveURL(new RegExp(`${today}$`));
	await expect(page.getByText(FOOD).first()).toBeVisible();
	await sent('food_entry_created');

	await page.goto(`/food-diary/${today}/add-activity`);
	await page.getByLabel('Name').fill(ACTIVITY);
	await page.getByLabel('Calories burned').fill('240');
	await page.getByRole('button', { name: 'Log activity' }).click();
	await expect(page.getByText(ACTIVITY)).toBeVisible();
	await sent('activity_entry_created');

	await page.goto(`/food-diary/${today}/add-food`);
	await page.getByRole('searchbox').or(page.getByRole('textbox')).first().fill(SEARCH);
	await expect(page).toHaveURL(new RegExp(`search=${SEARCH}`));
	await sent('food_searched');
	// A new page view while the search is in the address and the referrer.
	await page.reload();
	await expect(page).toHaveURL(new RegExp(`search=${SEARCH}`));
	const clicksBefore = named(events, '$autocapture').length;
	await page.getByRole('button', { name: 'Menu' }).click();
	await sent('$autocapture', clicksBefore + 1);

	await openChat(page);
	await page.locator('input[type=file]').last().setInputFiles({
		name: 'lunch.png',
		mimeType: 'image/png',
		buffer: PNG
	});
	await expect(page.locator('img[src^="blob:"]')).toBeVisible();
	await page.getByPlaceholder('Tell me what you ate...').fill(MESSAGE);
	await page.getByRole('button', { name: 'Send' }).click();
	await expect(page.getByText(MESSAGE).first()).toBeVisible();
	await sent('chat_message_sent');

	// Losing the stored identity while signed in must not turn the person into someone new.
	const replaysBefore = named(events, '$snapshot').length;
	await page.evaluate(() => {
		localStorage.clear();
		sessionStorage.clear();
	});
	await context.clearCookies({ name: /^ph_/ });
	const identifiedBefore = named(events, '$identify').length;
	await page.goto('/dashboard');
	await expect.poll(() => named(events, '$identify').length).toBeGreaterThan(identifiedBefore);
	// The recorder holds a replay back until someone uses the page.
	await page.getByRole('button', { name: 'Menu' }).click();
	await expect.poll(() => named(events, '$snapshot').length).toBeGreaterThan(replaysBefore);

	// The journey belongs to the account…
	expect(named(events, '$pageview').length).toBeGreaterThan(0);
	for (const { properties } of named(events, '$identify')) expect(properties.distinct_id).toBe(id);
	expect(named(events, 'food_entry_created')[0].properties.distinct_id).toBe(id);

	// …and nothing private is in it.
	for (const text of [email, NAME, FOOD, ACTIVITY, SEARCH, MESSAGE, 'blob:http'])
		expect.soft(leaks(events, text), text).toEqual([]);
});
