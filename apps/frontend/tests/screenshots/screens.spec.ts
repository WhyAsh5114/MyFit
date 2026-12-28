import { expect, test, type Page, type Route } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { API, EXT, FORMAT, MAIL, OUT_DIR, WEB } from './support/env.js';
import { findSmallTargets } from './support/tap-targets.js';
import { day, openGroup, seedHistory } from '../e2e/support/diary.js';
import { fakeHealth } from '../e2e/support/health.js';
import { settle } from '../e2e/support/settle.js';

/** One captured screen. The gallery groups by `group` and lists `note` under the title. */
type Screen = { id: string; group: string; title: string; note: string };

const CORS = {
	'access-control-allow-origin': WEB,
	'access-control-allow-credentials': 'true',
	'access-control-allow-headers': 'content-type',
	'access-control-allow-methods': 'POST, OPTIONS'
};

/** A chat reply as the AI SDK's UI message stream. The real model is never called. */
const reply = (...chunks: object[]) => ({
	status: 200,
	headers: { ...CORS, 'content-type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' },
	body: [...chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`), 'data: [DONE]\n\n'].join('')
});

const text = (id: string, delta: string) => [
	{ type: 'text-start', id },
	{ type: 'text-delta', id, delta },
	{ type: 'text-end', id }
];
const foodCard = (toolCallId: string, input: object) => ({
	type: 'tool-input-available',
	toolCallId,
	toolName: 'createFoodEntry',
	input
});
const turn = (...chunks: object[]) =>
	reply(
		{ type: 'start' },
		{ type: 'start-step' },
		...chunks,
		{ type: 'finish-step' },
		{ type: 'finish' }
	);

/** A tool the server answers itself: its call and result arrive in one step of the stream. */
const serverTool = (toolCallId: string, toolName: string, input: object, output: object) => [
	{ type: 'tool-input-available', toolCallId, toolName, input },
	{ type: 'tool-output-available', toolCallId, output }
];
const step = (...chunks: object[]) => [{ type: 'start-step' }, ...chunks, { type: 'finish-step' }];

const SAMPLE_FOODS = [
	{
		name: 'Greek yogurt',
		quantityG: 150,
		energyKcal_100g: 65,
		carbohydratesG_100g: 4,
		fatG_100g: 0.4,
		proteinsG_100g: 10
	},
	{
		name: 'Rolled oats',
		quantityG: 60,
		energyKcal_100g: 370,
		carbohydratesG_100g: 62,
		fatG_100g: 7,
		proteinsG_100g: 13
	}
];
const SANDWICH = {
	name: 'Grilled chicken sandwich',
	quantityG: 220,
	energyKcal_100g: 210,
	carbohydratesG_100g: 22,
	fatG_100g: 7,
	proteinsG_100g: 15
};
const PIZZA = {
	name: 'Pepperoni pizza',
	quantityG: 700,
	energyKcal_100g: 266,
	carbohydratesG_100g: 33,
	fatG_100g: 10,
	proteinsG_100g: 11
};

/** Several foods for one card: name, meal, grams, then kcal, carbs, fat and protein per 100 g. */
const manyFoods = (
	foods: [string, string, number, number, number, number, number][],
	eatenAt?: string
) =>
	foods.map(([name, meal, quantityG, kcal, carbs, fat, protein], index) =>
		foodCard(`many-${name}-${index}`, {
			name,
			meal,
			eatenAt,
			quantityG,
			energyKcal_100g: kcal,
			carbohydratesG_100g: carbs,
			fatG_100g: fat,
			proteinsG_100g: protein
		})
	);
const BREAKFAST = manyFoods([
	['Boiled eggs', 'Breakfast', 100, 155, 1.1, 10.6, 12.6],
	['Toast with butter', 'Breakfast', 70, 336, 44, 13.4, 8.6],
	['Banana', 'Breakfast', 118, 89, 22.8, 0.3, 1.1],
	['Coffee with milk', 'Breakfast', 240, 16, 1.3, 0.7, 1]
]);
const yesterdayAt = (time: string) => {
	const day = new Date();
	day.setDate(day.getDate() - 1);
	return `${day.toLocaleDateString('en-CA')}T${time}`;
};
const WHOLE_DAY = [
	...manyFoods(
		[
			['Boiled eggs', 'Breakfast', 100, 155, 1.1, 10.6, 12.6],
			['Toast with butter', 'Breakfast', 70, 336, 44, 13.4, 8.6]
		],
		yesterdayAt('08:30')
	),
	...manyFoods(
		[
			['Dal tadka', 'Lunch', 250, 106, 13.2, 3.6, 5.6],
			['Steamed basmati rice with ghee and cumin', 'Lunch', 180, 130, 28.3, 0.3, 2.7]
		],
		yesterdayAt('13:00')
	),
	...manyFoods([['Grilled chicken breast', 'Dinner', 170, 165, 0, 3.6, 31]], yesterdayAt('20:00'))
];

/** Answers `/api/chat` by looking at the last message, so a conversation plays out like a real one. */
async function mockChat(page: Page) {
	// Naming a new chat is its own call: the title is the start of the first message.
	await page.route(`${API}/api/chat/title`, async (route: Route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
		const { text } = request.postDataJSON() as { text: string };
		return route.fulfill({
			status: 200,
			headers: { ...CORS, 'content-type': 'application/json' },
			body: JSON.stringify({ title: text.slice(0, 40) })
		});
	});
	// Photo storage isn't set up here. The app shows a photo it just sent from its own copy.
	await page.route(`${API}/api/chat/images`, (route: Route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill({ status: 201, headers: CORS, json: { id: crypto.randomUUID() } })
	);
	await page.route(`${API}/api/chat`, async (route: Route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });

		type Part = { type: string; text?: string; output?: unknown };
		const { messages } = request.postDataJSON() as {
			messages: { role: string; parts: Part[] }[];
		};
		const last = messages.at(-1)!;
		const json = JSON.stringify(last);
		const userText = messages
			.filter((message) => message.role === 'user')
			.at(-1)!
			.parts.map((part) => part.text ?? '')
			.join(' ');
		// The entry a name picks out of what the app read from the device, so the card names real ids.
		const read = last.parts.find((part) => part.type === 'tool-readFoodEntries')?.output as
			| { days: { entries: { id: string; name: string }[] }[] }
			| undefined;
		const idOf = (name: RegExp) =>
			read?.days.flatMap((day) => day.entries).find((entry) => name.test(entry.name))?.id;
		const readCall = (id: string) =>
			turn({
				type: 'tool-input-available',
				toolCallId: id,
				toolName: 'readFoodEntries',
				input: { from: new Date().toLocaleDateString('en-CA') }
			});
		const readRecipesOutput = last.parts.find((part) => part.type === 'tool-readRecipes')
			?.output as
			| { recipes: { id: string; name: string; ingredients: { id: string; name: string }[] }[] }
			| undefined;
		const recipeOf = (name: RegExp) =>
			readRecipesOutput?.recipes.find((recipe) => name.test(recipe.name));
		const readRecipesCall = (id: string) =>
			turn({
				type: 'tool-input-available',
				toolCallId: id,
				toolName: 'readRecipes',
				input: {}
			});

		if (/Save my protein shake recipe/.test(userText)) {
			if (/"output":\{"saved":true/.test(json))
				return route.fulfill(turn(...text('tcr', 'Saved Protein shake to your recipes.')));
			return route.fulfill(
				turn(...text('tcr0', 'Here is your Protein shake recipe:'), {
					type: 'tool-input-available',
					toolCallId: 'create-r1',
					toolName: 'createRecipe',
					input: {
						name: 'Protein shake',
						ingredients: [
							{
								name: 'Whole milk',
								quantityG: 300,
								energyKcal_100g: 60,
								carbohydratesG_100g: 5,
								fatG_100g: 3.3,
								proteinsG_100g: 3.2
							},
							{
								name: 'Whey protein isolate',
								quantityG: 30,
								energyKcal_100g: 386,
								carbohydratesG_100g: 6.7,
								fatG_100g: 2,
								proteinsG_100g: 85
							}
						]
					}
				})
			);
		}
		if (/for breakfast/.test(userText)) {
			if (last.role !== 'user') return route.fulfill(turn(...text('tm', 'All logged.')));
			return route.fulfill(
				turn(
					...text('tm0', 'Here is what I estimate:'),
					...(/for dinner/.test(userText) ? WHOLE_DAY : BREAKFAST)
				)
			);
		}
		if (/Log my overnight oats/.test(userText)) {
			if (/"tool-logRecipe"/.test(json) && /"logged":true/.test(json))
				return route.fulfill(turn(...text('tlr', 'Logged 1.5 portions of Overnight oats.')));
			const recipe = recipeOf(/overnight oats/i);
			if (!recipe) return route.fulfill(readRecipesCall('read-lr'));
			// Log on yesterday's diary so today's diary shots below keep one of each food.
			const yesterday = new Date();
			yesterday.setDate(yesterday.getDate() - 1);
			const eatenAt = `${yesterday.toLocaleDateString('en-CA')}T08:30`;
			return route.fulfill(
				turn({
					type: 'tool-input-available',
					toolCallId: 'log-r1',
					toolName: 'logRecipe',
					input: { recipeId: recipe.id, portions: 1.5, meal: 'Breakfast', eatenAt }
				})
			);
		}
		if (/Update my protein shake/.test(userText)) {
			if (/"tool-updateRecipe"/.test(json) && /"updated":true/.test(json))
				return route.fulfill(turn(...text('tur', 'Updated to Post-workout shake.')));
			const recipe = recipeOf(/protein shake/i);
			if (!recipe) return route.fulfill(readRecipesCall('read-ur'));
			const milk = recipe.ingredients.find((i) => /milk/i.test(i.name));
			return route.fulfill(
				turn(...text('tur0', 'Here are the changes to Protein shake:'), {
					type: 'tool-input-available',
					toolCallId: 'upd-r1',
					toolName: 'updateRecipe',
					input: {
						id: recipe.id,
						name: 'Post-workout shake',
						...(milk && { update: [{ id: milk.id, quantityG: 250 }] }),
						add: [
							{
								name: 'Banana',
								quantityG: 100,
								energyKcal_100g: 89,
								carbohydratesG_100g: 23,
								fatG_100g: 0.3,
								proteinsG_100g: 1.1
							}
						]
					}
				})
			);
		}
		if (/Delete my post-workout shake/.test(userText)) {
			if (/"tool-deleteRecipes"/.test(json) && /"deleted"/.test(json))
				return route.fulfill(turn(...text('tdr', 'Removed Post-workout shake from your recipes.')));
			const recipe = recipeOf(/post-workout shake/i);
			if (!recipe) return route.fulfill(readRecipesCall('read-dr'));
			return route.fulfill(
				turn({
					type: 'tool-input-available',
					toolCallId: 'del-r1',
					toolName: 'deleteRecipes',
					input: { ids: [recipe.id] }
				})
			);
		}

		if (/my (evening )?run/.test(userText)) {
			const readActivities = last.parts.find((part) => part.type === 'tool-readActivityEntries')
				?.output as { days: { entries: { id: string }[] }[] } | undefined;
			const id = readActivities?.days[0].entries[0]?.id;
			const call = (toolName: string, input: object) =>
				route.fulfill(
					turn({ type: 'tool-input-available', toolCallId: crypto.randomUUID(), toolName, input })
				);
			if (/"output":\{"(logged|updated|deleted)"/.test(json))
				return route.fulfill(turn(...text('ta', 'Done, your diary is up to date.')));
			if (/^Log/.test(userText))
				return call('createActivityEntry', { name: 'Evening run', calories: 320 });
			if (!id) return call('readActivityEntries', { from: new Date().toLocaleDateString('en-CA') });
			if (/^Change/.test(userText))
				return call('updateActivityEntries', { edits: [{ id, calories: 350 }] });
			return call('deleteActivityEntries', { ids: [id] });
		}
		if (/Big Mac/.test(userText) && last.role === 'user') {
			return route.fulfill(
				reply(
					{ type: 'start' },
					...step(
						...serverTool('s0', 'searchFoods', { query: 'mcdonalds burger' }, { foods: [] }),
						...serverTool('s1', 'searchFoods', { query: 'big mac' }, { foods: [] })
					),
					...step(
						...serverTool(
							's2',
							'webSearch',
							{ query: 'McDonald’s Big Mac nutrition facts' },
							{
								results: [
									{
										title: 'Big Mac nutrition',
										url: 'https://www.mcdonalds.com/big-mac',
										text: ''
									},
									{
										title: 'Big Mac calories and macros',
										url: 'https://www.nutritionix.com/big-mac',
										text: ''
									},
									{
										title: 'McDonald’s menu nutrition guide',
										url: 'https://www.fatsecret.com/mcd',
										text: ''
									}
								]
							}
						)
					),
					...step(
						...text(
							'tb',
							'A Big Mac is about **590 kcal** (46 g carbs, 34 g fat, 25 g protein), per the maker’s own page.'
						)
					),
					{ type: 'finish' }
				)
			);
		}
		if (/yogurt to/.test(userText)) {
			if (/"output":\{"updated"/.test(json))
				return route.fulfill(turn(...text('tu', 'Done, I changed your yogurt to **200 g**.')));
			const id = idOf(/yogurt/i);
			if (!id) return route.fulfill(readCall('read-u'));
			return route.fulfill(
				turn(...text('tu0', 'I found it. Here is the change:'), {
					type: 'tool-input-available',
					toolCallId: 'upd-1',
					toolName: 'updateFoodEntries',
					input: { edits: [{ id, name: 'Greek yogurt, plain', quantityG: 200 }] }
				})
			);
		}
		if (/Delete my oats/.test(userText)) {
			if (/"output":\{"deleted"/.test(json))
				return route.fulfill(turn(...text('td', 'Done, I removed the oats from your diary.')));
			const id = idOf(/oats/i);
			if (!id) return route.fulfill(readCall('read-d'));
			return route.fulfill(
				turn(...text('td0', 'These entries match:'), {
					type: 'tool-input-available',
					toolCallId: 'del-1',
					toolName: 'deleteFoodEntries',
					input: { ids: [id] }
				})
			);
		}
		if (/tool-readFoodEntries/.test(json)) {
			return route.fulfill(
				turn(
					...text(
						'tr',
						'Today you have had **3 foods**, about **782 kcal**:\n\n- Greek yogurt\n- Rolled oats\n- Grilled chicken sandwich'
					)
				)
			);
		}
		if (last.role === 'user' && /What did I eat/.test(json)) {
			return route.fulfill(
				turn({
					type: 'tool-input-available',
					toolCallId: 'read-1',
					toolName: 'readFoodEntries',
					input: { from: new Date().toLocaleDateString('en-CA') }
				})
			);
		}
		if (/"output":\{"logged"/.test(json)) {
			return route.fulfill(
				turn(
					...text(
						't1',
						'Done, I logged it:\n\n- 220 g sandwich\n- about **462 kcal**\n\nAnything else?'
					)
				)
			);
		}
		if (/requireClarification/.test(json) && /Grilled/.test(json)) {
			return route.fulfill(
				turn(...text('t0', 'Thanks! Here is **what I estimate**:'), foodCard('c2', SANDWICH))
			);
		}
		if (last.role === 'user' && /chicken sandwich/.test(json)) {
			return route.fulfill(
				turn({
					type: 'tool-input-available',
					toolCallId: 'c1',
					toolName: 'requireClarification',
					input: { message: 'How was the chicken cooked?', choices: ['Grilled', 'Fried', 'Raw'] }
				})
			);
		}
		if (/Quick question/.test(json)) {
			return route.fulfill(
				turn(
					{ type: 'reasoning-start', id: 'r' },
					{
						type: 'reasoning-delta',
						id: 'r',
						delta:
							'They ask about protein per meal. Their target is 160 g, so I will divide it and keep it short.'
					},
					{ type: 'reasoning-end', id: 'r' },
					...text(
						't',
						'Your protein target is **160 g** a day, so about **40 g** per meal across four meals.'
					)
				)
			);
		}
		if (/pizza/i.test(json)) return route.fulfill(turn(foodCard('pz', PIZZA)));
		const food = SAMPLE_FOODS.find((f) => json.includes(f.name)) ?? SAMPLE_FOODS[0];
		return route.fulfill(turn(foodCard('f', food)));
	});
}

/** Submits the email on the login form and waits for the code screen. */
async function requestCode(page: Page, email: string) {
	await page.getByLabel('Email').fill(email);
	await page.getByRole('button', { name: 'Continue' }).click();
	await page.getByRole('heading', { name: 'Enter verification code' }).waitFor();
}

/** Types the code the mail stub recorded for this address and verifies it. */
async function enterCode(page: Page, email: string) {
	let code: string | undefined;
	await expect
		.poll(async () => {
			const res = await fetch(`${MAIL}/otp?email=${encodeURIComponent(email)}`);
			code = res.ok ? ((await res.json()) as { code: string }).code : undefined;
			return code;
		})
		.toBeTruthy();
	await page.getByRole('textbox').fill(code!);
	await page.getByRole('button', { name: 'Verify' }).click();
}

test('capture every screen', async ({ page, browser }, testInfo) => {
	const theme = testInfo.project.name;
	const dir = join(OUT_DIR, theme);
	mkdirSync(dir, { recursive: true });

	const screens: Screen[] = [];
	const smallTargets: Record<string, string[]> = {};
	const shot = async (id: string, group: string, title: string, note = '', on = page) => {
		const small = await findSmallTargets(on);
		if (small.length) smallTargets[id] = small;
		await on.screenshot({
			path: join(dir, `${id}.${EXT}`),
			type: FORMAT,
			...(FORMAT === 'jpeg' && { quality: 72 })
		});
		screens.push({ id, group, title, note });
	};
	const go = async (path: string) => {
		await page.goto(path);
		// The app draws only once it has read the account, which is after the page has loaded.
		await expect(page.getByRole('main').or(page.getByRole('heading')).first()).toBeVisible();
		await settle(page);
	};
	const today = new Date().toLocaleDateString('en-CA');
	const diary = `/food-diary/${today}`;
	const send = async (message: string) => {
		await page.getByPlaceholder('Tell me what you ate...').fill(message);
		await page.getByRole('button', { name: 'Send' }).click();
	};
	/** Taps "Start a new chat" and waits for the empty chat, as the page keeps the old one until then. */
	const newChat = async () => {
		await page.getByRole('link', { name: 'Start a new chat' }).click();
		await page
			.getByRole('button', { name: 'Chat history' })
			.filter({ hasText: 'New chat' })
			.waitFor();
	};
	const logFromChat = async (message: string) => {
		await go('/chat');
		await send(message);
		await page.getByRole('button', { name: 'Log', exact: true }).click();
		// The card drops its buttons once the entry is saved and answered. Log alone turns into a
		// spinner while saving, so wait on Cancel, which stays until then.
		await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0);
	};

	// ---- signed out
	await go('/');
	await shot('landing', 'Account', 'Landing page', '/');
	await go('/login');
	await shot('login', 'Account', 'Log in', '/login');
	const email = `shots-${crypto.randomUUID()}@example.test`;
	await requestCode(page, email);
	await settle(page);
	await shot('login-otp', 'Account', 'Verification code', 'After entering an email');
	await enterCode(page, email);
	await page.getByLabel('Name').waitFor();
	await settle(page);
	await shot('onboarding', 'Onboarding', 'About you', '/onboarding');
	await page.getByLabel('Name').fill('Alex Morgan');
	await page.getByRole('button', { name: 'Set up later' }).click();
	await page.waitForURL(/food-diary/);
	await go('/dashboard');
	await shot('dashboard', 'Home', 'Dashboard', '/dashboard');

	// ---- onboarding, as another person so this account has no goal for the empty states below
	const other = await (await browser.newContext()).newPage();
	const step = async (id: string, title: string, note: string) => {
		await settle(other);
		await shot(`onboarding-${id}`, 'Onboarding', title, note, other);
	};
	const next = () => other.getByRole('button', { name: 'Next' }).click();
	const otherEmail = `shots-${crypto.randomUUID()}@example.test`;
	await other.goto('/login');
	await requestCode(other, otherEmail);
	await enterCode(other, otherEmail);
	await other.getByLabel('Name').fill('Sam Lee');
	await other.getByText('Female', { exact: true }).click();
	await other.getByRole('button', { name: 'Start' }).click();
	await other.getByRole('slider', { name: 'Weight' }).waitFor();
	await step('body', 'Your body', '/onboarding/body');
	await next();
	await other.getByRole('slider', { name: 'Height' }).waitFor();
	await step('body-height', 'Your body, height', 'Next opens each measure not set yet');
	await next();
	await next();
	await other.getByText('Steps from my phone').click();
	await step('activity', 'Activity', '/onboarding/activity');
	await other.getByText('A fixed amount').click();
	await step('activity-fixed', 'Activity, a fixed amount', '');
	await next();
	await other.getByText('Lose', { exact: true }).waitFor();
	await step('weight-change', 'Weight change', '/onboarding/weight-change');
	await other.getByText('Lose', { exact: true }).click();
	await step('weight-change-lose', 'Weight change, losing', 'The gray area is usually advised');
	const lower = other.getByRole('button', { name: '0.1 kg lower' });
	for (let i = 0; i < 9; i++) await lower.click();
	await step('weight-change-fast', 'Weight change, too fast', 'A card says why, with a link');
	await other.getByText('Gain', { exact: true }).click();
	await step('weight-change-gain', 'Weight change, gaining', '');
	await next();
	await other.getByText('High protein').waitFor();
	await step('macros', 'Macros', '/onboarding/macros');
	await other.getByRole('button', { name: 'Open diary' }).click();
	await other.waitForURL(/food-diary/);
	await step('done', 'Diary after onboarding', 'The gauge moves into the diary');
	await other.context().close();

	// ---- calendar and trend, as a third person with 14 weeks behind them
	const past = await (await browser.newContext()).newPage();
	const pastShot = async (id: string, title: string, note: string) => {
		await settle(past);
		await shot(id, 'Food diary', title, note, past);
	};
	const pastEmail = `shots-${crypto.randomUUID()}@example.test`;
	await past.goto('/login');
	await requestCode(past, pastEmail);
	await enterCode(past, pastEmail);
	await past.getByLabel('Name').fill('Kim Park');
	await past.getByRole('button', { name: 'Set up later' }).click();
	await past.waitForURL(/food-diary/);
	await past.getByRole('button', { name: '7-day average' }).click();
	await pastShot('diary-average-empty', 'Diary, before a finished day', '');
	await past.getByRole('link', { name: 'Trend' }).click();
	await past.getByText('Nothing logged in these days').waitFor();
	await pastShot('trend-empty', 'Trend, nothing logged', '');
	// A cut to about 1,450 kcal: most days under it, some over, a few not logged.
	const pattern = [1380, 1320, 1700, 1290, 1400, 1350, 1640, 1310, 1250, 0, 1420, 1360, 1180];
	const history = Array.from({ length: 98 }, (_, i) => ({
		offset: -1 - i,
		kcal: i === 0 ? 1800 : i === 1 ? 1650 : pattern[i % pattern.length]
	}));
	await seedHistory(
		past,
		history.filter(({ kcal }) => kcal > 0),
		-3850
	);
	await past.goto(`/food-diary/${day(-1)}`);
	await past.getByRole('button', { name: '7-day average' }).click();
	await pastShot(
		'diary-average',
		'Diary, 7-day average page',
		'Swipe the summary or tap the second dot'
	);
	await past.getByRole('button', { name: 'Choose a day' }).click();
	await past.locator('[aria-description="On target"]').first().waitFor();
	await pastShot('diary-calendar', 'Calendar', 'Tap the date');
	await past.keyboard.press('Escape');
	await past.getByRole('link', { name: 'Trend' }).click();
	await past.getByRole('heading', { name: 'Days', exact: true }).waitFor();
	await pastShot('trend', 'Trend, 7 days', '/food-diary/:date/trend');
	await past.getByRole('img', { name: 'Calories over or under' }).click();
	await past.getByRole('link', { name: 'Open day' }).waitFor();
	await pastShot('trend-day', 'Trend, a day tapped', 'The number above changes to the day');
	await past.getByRole('radio', { name: '30 days' }).click();
	await past.getByRole('heading', { name: '7 days at a time' }).waitFor();
	await pastShot('trend-30', 'Trend, 30 days', 'The line is the 7-day average');
	await past.getByRole('radio', { name: '90 days' }).click();
	await past.getByText('of 90 days logged').waitFor();
	await pastShot('trend-90', 'Trend, 90 days', '');
	// ---- activity the app adds by itself
	await past.goto('/food-diary/goal/activity');
	await past.getByRole('radio', { name: 'A fixed amount' }).click();
	await past.getByRole('button', { name: 'Save' }).click();
	await past.waitForURL(/food-diary\/goal$/);
	await past.goto(`/food-diary/${day()}`);
	await openGroup(past, 'Activity');
	await past.getByRole('button', { name: /^Daily fixed activity/ }).click();
	await pastShot('fixed-activity', 'Daily fixed activity', 'Tap the entry under Activity');
	await fakeHealth(past, 7842, { allowed: false });
	await past.goto('/food-diary/goal/activity');
	await past.getByRole('radio', { name: 'Steps from my phone' }).click();
	await past.getByRole('button', { name: 'Allow access' }).waitFor();
	await pastShot('goal-steps-denied', 'Goal, steps without access', 'Asks to read steps');
	await past.getByRole('button', { name: 'Allow access' }).click();
	await past.getByText('Updated from Health Connect').waitFor();
	await pastShot('goal-steps', 'Goal, steps from the phone', "Today's count, once allowed");
	await past.getByRole('button', { name: 'Save' }).click();
	await past.waitForURL(/food-diary\/goal$/);
	// A new page load starts the fake again.
	await fakeHealth(past, 7842);
	await past.goto(`/food-diary/${day()}/steps`);
	await past.getByText('Updated from Health Connect').waitFor();
	await pastShot('steps', 'Daily steps', '/food-diary/:date/steps');
	await fakeHealth(past, 7842, { allowed: false });
	await past.reload();
	await past.getByRole('button', { name: 'Allow access' }).waitFor();
	await pastShot('steps-denied', 'Daily steps, no access', 'The last saved count stays');
	await past.context().close();

	// ---- diary and goals, before and after setup
	await go(diary);
	await shot(
		'diary-empty',
		'Food diary',
		'Diary, no goal yet',
		'First visit, before any goals are set'
	);
	await go('/food-diary/goal');
	await shot('goal-empty', 'Goal', 'Goal, not set yet', '/food-diary/goal');
	await go('/food-diary/goal/body');
	await shot('goal-body-empty', 'Goal', 'Body, not filled in', 'Set goal on the diary opens it');
	await page.getByLabel('Bodyweight').fill('80');
	await page.getByLabel('Height').fill('180');
	await page.getByLabel('Age').fill('30');
	await page.getByLabel('Body fat').fill('18');
	await page.getByText('Male', { exact: true }).click();
	await settle(page);
	await shot('goal-body', 'Goal', 'Body, filled in', 'The goal is calculated as you type');
	await page.getByRole('button', { name: 'Save' }).click();
	await page.waitForURL(/food-diary\/goal$/);
	await settle(page);
	await shot('goal', 'Goal', 'Goal', 'Each part opens its own page');
	await go('/food-diary/goal/activity');
	await page.getByRole('radio', { name: 'Steps from my phone' }).click();
	await settle(page);
	await shot(
		'goal-activity-phone',
		'Goal',
		'Activity, Steps from my phone',
		'No Health in the browser'
	);
	await page.getByRole('radio', { name: 'A fixed amount' }).click();
	await settle(page);
	await shot('goal-activity', 'Goal', 'Activity, A fixed amount', 'The chosen option opens');
	await go('/food-diary/goal/weight-change');
	await shot('goal-weight-change', 'Goal', 'Weight change', '0.1 kg a step');
	for (let i = 0; i < 9; i++) await page.getByRole('button', { name: '0.1 kg lower' }).click();
	await page.getByRole('link', { name: 'Read why' }).waitFor();
	await settle(page);
	await shot('goal-weight-change-note', 'Goal', 'Weight change, too fast', 'Links to the docs');
	await go('/food-diary/goal/macros');
	await shot('goal-macros', 'Goal', 'Macros', 'The split in grams follows');
	await go('/food-diary/meals');
	await shot('meals', 'Food diary', 'Meals', 'Drag the handle to reorder');
	await go('/food-diary/recipes');
	await shot('recipes-empty', 'Recipes', 'Recipes, none yet', '/food-diary/recipes');
	await go(diary);
	await shot('diary-goal', 'Food diary', 'Diary, goal set, nothing logged');

	// ---- add food
	await go(`${diary}/add-food`);
	await shot('add-food', 'Add food', 'Add food', '/food-diary/:date/add-food');
	await page.getByPlaceholder('apple pie').fill('yogurt');
	await page.getByText('Greek Yogurt, Plain').first().waitFor();
	await settle(page);
	await shot('add-food-results', 'Add food', 'Search results', 'Typing "yogurt"');
	await page.getByText('Greek Yogurt, Plain').first().click();
	await page.getByRole('button', { name: 'Edit nutrition' }).first().waitFor();
	await settle(page);
	await shot('add-food-detail', 'Add food', 'Food detail', 'Before logging');
	await page.getByRole('button', { name: 'Edit nutrition' }).first().click();
	await settle(page);
	await shot('nutrition-editor', 'Add food', 'Edit nutrition', 'A sheet over the food detail');
	await page.keyboard.press('Escape');
	await go(`${diary}/add-food/manual`);
	await shot('add-manual', 'Add food', 'Add manually', '/food-diary/:date/add-food/manual');
	await go(`${diary}/add-food/scan`);
	await shot('add-scan', 'Add food', 'Scan a barcode', 'The test browser has no camera');
	await go(`${diary}/add-activity`);
	await shot('add-activity', 'Add food', 'Add activity', '/food-diary/:date/add-activity');
	await page.getByLabel('Name').fill('Morning run');
	await page.getByLabel('Calories burned').fill('320');
	await settle(page);
	await shot('add-activity-filled', 'Add food', 'Add activity, filled', 'After moves as you type');

	// ---- chat
	await mockChat(page);
	await go('/chat');
	await shot('chat-notice', 'Chat', 'Before the first chat', 'Opens the chat once agreed');
	await page.getByRole('button', { name: 'Agree and start chatting' }).click();
	for (const food of SAMPLE_FOODS) await logFromChat(`I ate ${food.name}`);
	// The foods just logged are now the user's history.
	await go(`${diary}/add-food`);
	await shot('add-food-history', 'Add food', 'Your foods', 'Ranked by how often and how recently');
	await page.getByPlaceholder('apple pie').fill('yogurt');
	await page.getByText('Greek Yogurt, Plain').first().waitFor();
	await settle(page);
	await shot(
		'add-food-history-search',
		'Add food',
		'Your foods, then the database',
		'Typing "yogurt"'
	);
	await page.getByRole('link', { name: /^Greek yogurt/ }).click();
	await page.waitForURL(/add-food\/history\//);
	await settle(page);
	await shot('add-food-history-detail', 'Add food', 'A food from your history', 'Its last amount');

	// ---- recipes, made from the foods just logged
	await go('/food-diary/recipes/new');
	await shot('recipes-new', 'Recipes', 'New recipe', '/food-diary/recipes/new');
	await page.getByRole('button', { name: 'Add foods' }).click();
	await page.getByRole('button', { name: 'Add Greek yogurt to the recipe' }).click();
	await page.getByRole('button', { name: 'Add Rolled oats to the recipe' }).click();
	await settle(page);
	await shot(
		'recipes-add-foods',
		'Recipes',
		'Add foods',
		'A sheet over the recipe; + adds, ✓ removes'
	);
	await page.getByRole('button', { name: 'Done' }).click();
	await page.getByLabel('Name').fill('Overnight oats');
	await settle(page);
	await shot(
		'recipes-new-filled',
		'Recipes',
		'New recipe, filled',
		'Heaviest first; each ring fills to the food’s share of the calories'
	);
	await page.getByRole('button', { name: /^Rolled oats/ }).click();
	await settle(page);
	await shot('recipes-food-open', 'Recipes', 'A food, opened', 'Change the amount or remove it');
	await page.getByRole('button', { name: 'Done' }).click();
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await page.waitForURL(/food-diary\/recipes(\?.*)?$/);
	await settle(page);
	await shot('recipes', 'Recipes', 'Recipes', 'The saved recipe highlights');
	await page.getByRole('link', { name: /^Overnight oats/ }).click();
	await page.getByRole('link', { name: 'Edit recipe' }).click();
	await page.waitForURL(/\/edit(\?.*)?$/);
	await settle(page);
	await shot('recipes-edit', 'Recipes', 'Edit recipe', 'Delete shows an Undo toast');
	// Logged on yesterday's diary, so the diary shots below keep one of each food.
	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	const recipeDiary = `/food-diary/${yesterday.toLocaleDateString('en-CA')}`;
	await go(`${recipeDiary}/add-food`);
	// A full load shows the page only once the account is ready, after `settle` may have returned.
	await page.getByRole('heading', { name: 'Recipes' }).waitFor();
	await settle(page);
	await shot('add-food-recipes', 'Recipes', 'Recipes on Add food', '+ logs every food at once');
	await page.getByRole('link', { name: /^Overnight oats/ }).click();
	await page.waitForURL(/food-diary\/recipes\//);
	await settle(page);
	await shot('recipes-log', 'Recipes', 'Log a recipe', 'Portions scale every food');
	await page.getByRole('button', { name: 'Half a portion more' }).click();
	await page.getByRole('button', { name: 'Log foods' }).click();
	await page.waitForURL(new RegExp(`${recipeDiary}$`));
	await settle(page);
	await shot(
		'recipes-logged',
		'Recipes',
		'Diary after logging a recipe',
		'Each food is its own entry'
	);
	await go('/chat');
	await shot('chat-empty', 'Chat', 'Chat, empty', '/chat');
	await page
		.locator('input[type=file][multiple]')
		.setInputFiles(['meal', 'salad', 'gym'].map((name) => `src/lib/assets/backdrops/${name}.webp`));
	await expect(page.locator('[data-slot=attachment][data-state=done]')).toHaveCount(3);
	await shot('chat-photos', 'Chat', 'Photos attached', 'The row scrolls sideways');
	await send('Here is my lunch. What did I eat today?');
	await page.getByText('Today you have had').waitFor();
	await settle(page);
	await shot(
		'chat-read',
		'Chat',
		'Reading the diary',
		'The app reads the entries on the device and the reply uses them'
	);
	await page.getByRole('button', { name: 'View photo' }).first().click();
	await settle(page);
	await shot('chat-photo-open', 'Chat', 'A photo opened', 'The whole photo, whatever its shape');
	await page.getByRole('button', { name: 'Done' }).click();
	await expect(page.getByRole('dialog')).toBeHidden();
	await newChat();
	await send('Quick question: how much protein per meal?');
	await page.getByText('Your protein target').waitFor();
	await settle(page);
	await shot('chat-reasoning', 'Chat', 'A reply after thinking', 'The thinking is not shown');
	await page.getByRole('button', { name: 'Report or dislike reply' }).click();
	await settle(page);
	await shot('chat-report', 'Chat', 'Report a reply', 'One tap on a reason sends it');
	await page.keyboard.press('Escape');
	await newChat();
	await send('I had a chicken sandwich');
	await page.getByText('How was the chicken cooked?').waitFor();
	await settle(page);
	await shot('chat-question', 'Chat', 'A clarifying question', 'Tapping a choice does not send it');
	await page.getByRole('radio', { name: 'Grilled' }).click();
	await page.getByRole('button', { name: 'Send' }).first().click();
	await page.getByRole('button', { name: 'Log', exact: true }).waitFor();
	await settle(page);
	await shot('chat-card', 'Chat', 'Confirm a food entry', 'Log or cancel');
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await page.getByText('Anything else?').waitFor();
	await settle(page);
	await shot('chat-done', 'Chat', 'Entry logged', 'The card shows Logged');
	await newChat();
	await send('Eggs, toast, a banana and coffee for breakfast');
	await page.getByRole('button', { name: 'Log 4' }).waitFor();
	await settle(page);
	await shot('chat-foods', 'Chat', 'Confirm several foods', 'One card, one confirm');
	await page.getByRole('checkbox', { name: 'Coffee with milk' }).click();
	await page.getByRole('button', { name: /^Boiled eggs/ }).click();
	await settle(page);
	await shot('chat-foods-open', 'Chat', 'A food left out, another opened', 'The totals follow');
	// Cancelled, so the diary shots stay as they are.
	await page.getByRole('button', { name: 'Cancel', exact: true }).click();
	await page.getByText('All logged.').waitFor();
	await newChat();
	await send(
		'Yesterday I had eggs and toast for breakfast, dal and rice for lunch, chicken for dinner'
	);
	await page.getByRole('button', { name: 'Log 5' }).waitFor();
	await settle(page);
	await shot('chat-foods-day', 'Chat', 'Foods for several meals', 'Each heading picks its meal');
	await page.getByRole('checkbox', { name: 'Toast with butter' }).click();
	await page.getByRole('button', { name: 'Log 4' }).click();
	await page.getByText('All logged.').waitFor();
	await settle(page);
	await shot('chat-foods-done', 'Chat', 'Several foods logged', 'The food left out is named');
	await page.unroute(`${API}/api/chat`);
	await page.route(`${API}/api/chat`, (route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill({ status: 500, headers: CORS, body: 'nope' })
	);
	await page.unroute(`${API}/api/chat`);
	await mockChat(page);
	await newChat();
	await send('How many calories are in a Big Mac?');
	await page.getByText('A Big Mac is about').waitFor();
	await settle(page);
	await shot('chat-search', 'Chat', 'Food and web search', 'One line says what was checked');
	await page.getByRole('button', { name: /^Checked/ }).click();
	await settle(page);
	await shot('chat-steps', 'Chat', 'What was checked', 'Each lookup, then the sources');
	await page.getByRole('button', { name: /^Sources/ }).click();
	await settle(page);
	await shot('chat-web-sources', 'Chat', 'Web sources', 'Each source is one tap away');
	await newChat();
	await send('Change my yogurt to 200 g');
	await page.getByRole('button', { name: /^Update 1/ }).waitFor();
	await settle(page);
	await shot('chat-update', 'Chat', 'Confirm an edit', 'Old and new values, one confirm');
	await page.getByRole('button', { name: /^Update 1/ }).click();
	await page.getByText('Done, I changed').waitFor();
	await settle(page);
	await shot('chat-update-done', 'Chat', 'Edit applied', 'The card lists what changed');
	await newChat();
	await send('Delete my oats entry');
	await page.getByRole('button', { name: /^Delete 1/ }).waitFor();
	await settle(page);
	await shot('chat-delete', 'Chat', 'Confirm a delete', 'The entries to remove, one confirm');
	await page.getByRole('button', { name: /^Delete 1/ }).click();
	await page.getByText('Done, I removed').waitFor();
	await settle(page);
	await shot('chat-delete-done', 'Chat', 'Entries deleted', 'The card lists what was removed');
	await newChat();
	await send('Log my evening run, 320 kcal');
	await page.getByRole('button', { name: 'Log', exact: true }).waitFor();
	await settle(page);
	await shot('chat-activity', 'Chat', 'Log an activity', 'The calories as given, one confirm');
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await page.getByText('your diary is up to date').waitFor();
	await send('Change my run to 350 kcal');
	await page.getByRole('button', { name: /^Update 1/ }).waitFor();
	await settle(page);
	await shot('chat-activity-update', 'Chat', 'Change an activity', 'Old and new values');
	await page.getByRole('button', { name: /^Update 1/ }).click();
	await page.getByText('your diary is up to date').nth(1).waitFor();
	// Deleted again, so the diary shots below keep their activity.
	await send('Delete my run');
	await page.getByRole('button', { name: /^Delete 1/ }).waitFor();
	await settle(page);
	await shot('chat-activity-delete', 'Chat', 'Delete an activity', 'After the updated card');
	await page.getByRole('button', { name: /^Delete 1/ }).click();
	await page.getByText('your diary is up to date').nth(2).waitFor();
	await newChat();
	await send('Save my protein shake recipe');
	await page.getByRole('button', { name: 'Save recipe' }).waitFor();
	await settle(page);
	await shot('chat-recipe-create', 'Chat', 'Create a recipe', 'Macro chart and share rings');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await page.getByText('Saved Protein shake').waitFor();
	await newChat();
	await send('Log my overnight oats');
	await page.getByRole('button', { name: 'Log', exact: true }).waitFor();
	await settle(page);
	await shot('chat-recipe-log', 'Chat', 'Log a recipe', 'Adjust portions and meal, then confirm');
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await page.getByText('Logged 1.5 portions').waitFor();
	await settle(page);
	await shot('chat-recipe-log-done', 'Chat', 'Recipe logged', 'The card shows Logged');
	await newChat();
	await send('Update my protein shake');
	await page.getByRole('button', { name: 'Save changes' }).waitFor();
	await settle(page);
	await shot('chat-recipe-update', 'Chat', 'Update a recipe', 'Macro delta and ingredient diff');
	await page.getByRole('button', { name: 'Save changes' }).click();
	await page.getByText('Updated to Post-workout shake').waitFor();
	await settle(page);
	await shot('chat-recipe-update-done', 'Chat', 'Recipe updated', 'The card shows Updated');
	await newChat();
	await send('Delete my post-workout shake');
	await page.getByRole('button', { name: /^Delete 1/ }).waitFor();
	await settle(page);
	await shot('chat-recipe-delete', 'Chat', 'Delete a recipe', 'Past diary entries stay intact');
	await page.getByRole('button', { name: /^Delete 1/ }).click();
	await page.getByText('Removed Post-workout shake').waitFor();
	await settle(page);
	await shot(
		'chat-recipe-delete-done',
		'Chat',
		'Recipe deleted',
		'The card lists what was removed'
	);
	await page.unroute(`${API}/api/chat`);
	await page.route(`${API}/api/chat`, (route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill({ status: 500, headers: CORS, body: 'nope' })
	);
	await newChat();
	await send('Hello');
	await page.getByText("couldn't answer").waitFor();
	await settle(page);
	await shot('chat-error', 'Chat', 'When the reply fails', 'Try again re-sends');
	await page.unroute(`${API}/api/chat`);
	await page.getByRole('button', { name: 'Chat history' }).click();
	await settle(page);
	await shot('chat-history', 'Chat', 'Chat history', 'Search and switch chats from the title');
	await page.keyboard.press('Escape');

	// ---- diary with entries
	await go(diary);
	await shot(
		'diary',
		'Food diary',
		'Diary with entries',
		'Today is in progress, so under target stays neutral'
	);
	await openGroup(page, 'No meal');
	await settle(page);
	await shot(
		'diary-meal-open',
		'Food diary',
		'Diary, a meal open',
		'Tap a meal to see its entries'
	);
	await page.getByRole('button', { name: 'Calorie goal breakdown' }).click();
	await settle(page);
	await shot(
		'diary-goal-breakdown',
		'Food diary',
		'Calorie goal breakdown',
		'Tap the gauge to see BMR, activity and thermic effect'
	);
	await page.keyboard.press('Escape');
	await settle(page);
	await page.getByRole('button', { name: 'Micronutrients, 1 of 2' }).click();
	await settle(page);
	await shot(
		'diary-micronutrients',
		'Food diary',
		'Diary, micronutrients page',
		'Swipe the summary or tap the third dot'
	);
	await page.getByRole('button', { name: 'Micronutrients, 2 of 2' }).click();
	await settle(page);
	await shot(
		'diary-micronutrients-2',
		'Food diary',
		'Diary, second micronutrients page',
		'Magnesium, zinc and the vitamins'
	);
	await page.getByRole('button', { name: 'Macros' }).click();
	await settle(page);
	await page.getByRole('link', { name: 'Share day' }).click();
	await page.waitForURL(new RegExp(`${today}/share$`));
	await settle(page);
	await shot('diary-share', 'Food diary', 'Share day', '/food-diary/:date/share');
	await page.getByRole('button', { name: 'Micros' }).click();
	await page.getByRole('button', { name: 'Privacy' }).click();
	await settle(page);
	await shot(
		'diary-share-options',
		'Food diary',
		'Share day, micros and privacy',
		'Swipe the carousel or tap a dot; privacy switches hide fields'
	);
	await page.getByRole('button', { name: 'Done' }).click();
	await settle(page);
	await page.getByRole('button', { name: 'Activity' }).click();
	await settle(page);
	await shot('diary-share-activity', 'Food diary', 'Share day, activity', 'Gym backdrop');
	await page.getByRole('button', { name: 'Meals' }).click();
	await settle(page);
	await shot('diary-share-meals', 'Food diary', 'Share day, meals', 'Meal prep bowls backdrop');
	await page.setViewportSize({ width: 900, height: 844 });
	await settle(page);
	await page.screenshot({
		path: join(OUT_DIR, theme, `diary-share-desktop.${EXT}`),
		type: FORMAT === 'png' ? 'png' : 'jpeg',
		quality: FORMAT === 'png' ? undefined : 85
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await go(diary);
	await page.getByRole('button', { name: 'Data sync' }).click();
	await settle(page);
	await shot('sync-drawer', 'Food diary', 'Sync drawer', 'Tap the cloud in the header');
	await page.keyboard.press('Escape');
	await settle(page);
	await openGroup(page, 'No meal');
	await page.getByText('Greek yogurt').click();
	await page.waitForURL(/edit-food\//);
	await settle(page);
	await shot('edit-food', 'Food diary', 'Edit entry', '/food-diary/:date/edit-food/:id');
	await page.getByRole('button', { name: 'Delete entry' }).click();
	await page.waitForURL(new RegExp(`${today}$`));
	await settle(page);
	await shot('delete-undo', 'Food diary', 'After deleting an entry', 'Undo restores it');
	await page.getByRole('button', { name: 'Undo' }).click();
	await settle(page);
	await shot('undo-highlight', 'Food diary', 'After Undo', 'The restored entry highlights briefly');
	await page.getByRole('button', { name: 'Menu' }).click();
	await settle(page);
	await shot('sidebar', 'Home', 'Navigation menu', 'Opened from the header');
	await page.keyboard.press('Escape');
	await settle(page);

	// ---- over the goal, then a finished day
	await mockChat(page);
	await logFromChat('pizza');
	await go(diary);
	await shot(
		'diary-over',
		'Food diary',
		'Diary, over the goal',
		'Amber arrow and a tick at the goal, never red'
	);
	await go(`${diary}/add-activity`);
	await page.getByLabel('Name').fill('Evening walk with the dog');
	await page.getByLabel('Calories burned').fill('240');
	await settle(page);
	await shot(
		'add-activity-over',
		'Add food',
		'Add activity, over the goal',
		'Left of the line is over'
	);
	await page.getByRole('button', { name: 'Log activity' }).click();
	await page.waitForURL(new RegExp(`${today}$`));
	// The diary scrolls to the new entry.
	await expect(page.getByRole('link', { name: 'Evening walk with the dog' })).toBeInViewport({
		ratio: 1
	});
	await settle(page);
	await shot('diary-activity', 'Food diary', 'Diary after logging an activity', 'Highlights once');
	await page.getByRole('link', { name: 'Evening walk with the dog' }).click();
	await page.getByRole('button', { name: 'Update entry' }).waitFor();
	await settle(page);
	await shot('edit-activity', 'Add food', 'Edit activity', 'The first bar is the day without it');
	// Not `setFixedTime`: SvelteKit names history entries by the time, so with a stopped clock every
	// page loaded after this would open at the last one's scroll position.
	await page.clock.setSystemTime(new Date(Date.now() + 3 * 86_400_000));
	await go(diary);
	await shot(
		'diary-finished',
		'Food diary',
		'A finished day',
		'Past days are judged against the goal; the arrow and amber say how it went'
	);

	// ---- settings and info pages
	await go('/settings');
	await shot('settings', 'Account', 'Settings', '/settings');
	await page.getByRole('button', { name: 'Delete', exact: true }).click();
	await settle(page);
	await shot('delete-account', 'Account', 'Delete account', 'Settings, Delete');
	await go('/account');
	await shot('account', 'Account', 'Account', '/account');
	await go('/docs');
	await shot('docs', 'Docs', 'Docs', '/docs');
	await go('/docs/first-day');
	await shot('docs-first-day', 'Docs', 'Tutorial', '/docs/first-day');
	await go('/docs/log-food');
	await shot('docs-log-food', 'Docs', 'How-to guide', '/docs/log-food');
	await go('/docs/features');
	await shot('docs-features', 'Docs', 'Features', '/docs/features');
	await go('/docs/terms');
	await shot('docs-terms', 'Docs', 'Terms', '/docs/terms');
	await go('/docs/calculations');
	await shot('docs-calculations', 'Docs', 'Calculations', '/docs/calculations');
	await page.getByRole('heading', { name: 'Worked example' }).scrollIntoViewIfNeeded();
	await settle(page);
	await shot('docs-calculations-example', 'Docs', 'Calculations, example', 'Computed by the app');
	await go('/docs/about-your-goal');
	await shot('docs-about-your-goal', 'Docs', 'Explanation', '/docs/about-your-goal');
	await go('/docs/pace');
	await shot('docs-pace', 'Docs', 'Pace', 'The pace note links here');
	await go('/privacy-policy');
	await shot('privacy', 'Account', 'Privacy policy', '/privacy-policy');
	await go('/terms-of-service');
	await shot('terms', 'Account', 'Terms of service', '/terms-of-service');

	// Controls under the 44px rule (DESIGN.md), listed per screen so a regression is easy to find.
	const report = Object.entries(smallTargets).map(
		([id, list]) => `${id}\n${list.map((l) => `  ${l}`).join('\n')}`
	);
	writeFileSync(join(dir, 'tap-targets.txt'), report.join('\n') || 'All tap targets reach 44px.');
	console.log(
		`[${theme}] ${report.length ? `Small tap targets on ${report.length} screens:\n${report.join('\n')}` : 'All tap targets reach 44px.'}`
	);

	// One theme describes the set; the canvas pairs the other by id.
	if (theme === 'light') {
		writeFileSync(
			join(OUT_DIR, 'manifest.json'),
			JSON.stringify({ ext: EXT, capturedAt: new Date().toISOString(), screens }, null, '\t')
		);
	}
});
