import { expect, test } from '@playwright/test';
import { API, clickLogout, signUp } from './support/auth.js';
import { openChat } from './support/chat.js';
import { openGroup } from './support/diary.js';
import { WEB } from './support/env.js';
import { collectAnalytics } from './support/posthog.js';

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

/** A response in the AI SDK's UI message stream format, which the chat client reads. */
const stream = (...chunks: object[]) => ({
	status: 200,
	headers: {
		...CORS,
		'content-type': 'text/event-stream',
		'x-vercel-ai-ui-message-stream': 'v1'
	},
	body: [...chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`), 'data: [DONE]\n\n'].join(
		''
	)
});

test('the chat says where messages go, and opens only once the user agrees', async ({ page }) => {
	const email = await signUp(page);
	const box = page.getByPlaceholder('Tell me what you ate...');
	const agree = page.getByRole('button', { name: 'Agree and start chatting' });
	await page.goto('/chat');
	await expect(page.getByText('DeepSeek')).toBeVisible();
	await expect(box).toHaveCount(0);

	await agree.click();
	await expect(box).toBeVisible();
	await page.reload();
	await expect(box).toBeVisible();

	// Another account on this device has not agreed to anything.
	await clickLogout(page, email);
	await expect(page).toHaveURL(/\/login/);
	await signUp(page);
	await page.goto('/chat');
	await expect(agree).toBeVisible();
	await expect(box).toHaveCount(0);
});

test('the chat shows a streamed question and sends the chosen answer back', async ({ page }) => {
	const bodies: { messages: { role: string; parts: { type: string; output?: string }[] }[] }[] = [];
	await page.route(`${API}/api/chat`, async (route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
		bodies.push(request.postDataJSON());
		await route.fulfill(
			bodies.length === 1
				? stream(
						{ type: 'start' },
						{ type: 'start-step' },
						{
							type: 'tool-input-available',
							toolCallId: 'call_1',
							toolName: 'requireClarification',
							input: { message: 'Which size?', choices: ['Small', 'Large'] }
						},
						{ type: 'finish-step' },
						{ type: 'finish' }
					)
				: stream(
						{ type: 'start' },
						{ type: 'start-step' },
						{ type: 'text-start', id: 't1' },
						{ type: 'text-delta', id: 't1', delta: 'Logged a large sandwich.' },
						{ type: 'text-end', id: 't1' },
						{ type: 'finish-step' },
						{ type: 'finish' }
					)
		);
	});

	await signUp(page);
	await openChat(page);
	// Enter adds a line instead of sending.
	const box = page.getByPlaceholder('Tell me what you ate...');
	await box.fill('I ate');
	await box.press('Enter');
	await box.pressSequentially('a sandwich');
	await expect(box).toHaveValue('I ate\na sandwich');
	await page.getByRole('button', { name: 'Send' }).click();

	await expect(page.getByText('Which size?')).toBeVisible();
	await page.getByRole('radio', { name: 'Large' }).click();
	// Picking a choice only selects it; Send answers.
	await page.locator('form').getByRole('button', { name: 'Send' }).click();

	await expect(page.getByText('Logged a large sandwich.')).toBeVisible();
	expect(bodies).toHaveLength(2);
	const answered = bodies[1].messages.flatMap((message) => message.parts);
	expect(
		answered.some((part) => part.type === 'tool-requireClarification' && part.output === 'Large')
	).toBe(true);
});

test('a reply can be copied, liked and reported, without sending what it says', async ({
	page,
	context
}) => {
	const events = await collectAnalytics(context);
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.route(`${API}/api/chat`, (route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill(
					stream(
						{ type: 'start' },
						{ type: 'start-step' },
						{ type: 'text-start', id: 't1' },
						{ type: 'text-delta', id: 't1', delta: 'Bananas are made of tungsten.' },
						{ type: 'text-end', id: 't1' },
						{ type: 'finish-step' },
						{ type: 'finish' }
					)
				)
	);
	await signUp(page);
	await openChat(page);
	await page.getByPlaceholder('Tell me what you ate...').fill('What are bananas made of?');
	await page.getByRole('button', { name: 'Send' }).click();
	await expect(page.getByText('Bananas are made of tungsten.')).toBeVisible();

	await page.getByRole('button', { name: 'Copy reply' }).click();
	await expect(page.getByText('Copied', { exact: true })).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
		'Bananas are made of tungsten.'
	);

	const like = page.getByRole('button', { name: 'Good reply' });
	await like.click();
	await expect(like).toBeDisabled();

	const dislike = page.getByRole('button', { name: 'Report or dislike reply' });
	await dislike.click();
	await page.getByRole('menuitem', { name: 'Wrong or made up' }).click();
	await expect(page.getByText('Reported. Thanks for telling us.')).toBeVisible();
	await expect(dislike).toBeDisabled();
	// The last answer stands.
	await expect(like).toBeEnabled();

	const reports = () => events.filter(({ event }) => event === 'chat_reply_reported');
	await expect.poll(() => reports().length).toBe(1);
	expect(reports()[0].properties).toMatchObject({
		reason: 'wrong',
		chat_id: page.url().split('/').at(-1),
		message_id: expect.any(String)
	});
	expect(events.filter(({ event }) => event === 'chat_reply_liked')).toHaveLength(1);
	expect(JSON.stringify(events)).not.toContain('tungsten');
});

test('regenerating replaces the reply, and the new one is saved', async ({ page }) => {
	const bodies: { messages: { role: string }[] }[] = [];
	await page.route(`${API}/api/chat`, (route) => {
		if (route.request().method() === 'OPTIONS')
			return route.fulfill({ status: 204, headers: CORS });
		bodies.push(route.request().postDataJSON());
		return route.fulfill(
			stream(
				{ type: 'start' },
				{ type: 'text-start', id: 't' },
				{ type: 'text-delta', id: 't', delta: `Answer number ${bodies.length}.` },
				{ type: 'text-end', id: 't' },
				{ type: 'finish' }
			)
		);
	});
	await signUp(page);
	await openChat(page);
	await page.getByPlaceholder('Tell me what you ate...').fill('How much protein do I need?');
	await page.getByRole('button', { name: 'Send' }).click();
	await expect(page.getByText('Answer number 1.')).toBeVisible();

	await page.getByRole('button', { name: 'Regenerate reply' }).click();
	await expect(page.getByText('Answer number 2.')).toBeVisible();
	await expect(page.getByText('Answer number 1.')).toBeHidden();
	expect(bodies[1].messages.map(({ role }) => role)).toEqual(['user']);

	// The chat list shows the saved chat, so the reload finds it.
	await expect(page.getByRole('button', { name: 'Chat history' })).toContainText('protein');
	await page.reload();
	await expect(page.getByText('Answer number 2.')).toBeVisible();
	await expect(page.getByText('Answer number 1.')).toBeHidden();
});

test('the chat reads the diary on the device and answers from it', async ({ page }) => {
	const today = new Date().toLocaleDateString('en-CA');
	type Body = {
		today?: string;
		messages: { role: string; parts: { type: string; output?: unknown }[] }[];
	};
	const bodies: Body[] = [];
	const answer = Promise.withResolvers<void>();

	await page.route(`${API}/api/chat`, async (route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
		const body = request.postDataJSON() as Body;
		bodies.push(body);
		const json = JSON.stringify(body.messages.at(-1));
		const start = [{ type: 'start' }, { type: 'start-step' }];
		const end = [{ type: 'finish-step' }, { type: 'finish' }];
		const reply = (text: string) =>
			route.fulfill(
				stream(
					...start,
					{ type: 'text-start', id: 't' },
					{ type: 'text-delta', id: 't', delta: text },
					{ type: 'text-end', id: 't' },
					...end
				)
			);
		if (json.includes('"output":"created"')) return reply('Logged.');
		if (json.includes('tool-readFoodEntries')) {
			await answer.promise;
			return route.fulfill(
				stream(
					...start,
					{ type: 'text-start', id: 't' },
					{ type: 'text-delta', id: 't', delta: 'You had a Greek yogurt.' },
					{ type: 'text-end', id: 't' },
					...end
				)
			);
		}
		const tool = json.includes('what did I eat')
			? { toolName: 'readFoodEntries', input: { from: today } }
			: { toolName: 'createFoodEntry', input: yogurt };
		return route.fulfill(
			stream(
				...start,
				{ type: 'tool-input-available', toolCallId: `call_${bodies.length}`, ...tool },
				...end
			)
		);
	});

	await signUp(page);
	await openChat(page);
	const message = page.getByPlaceholder('Tell me what you ate...');
	await message.fill('I ate yogurt');
	await page.getByRole('button', { name: 'Send' }).click();
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await expect(page.getByText('Logged', { exact: true })).toBeVisible();

	await message.fill('what did I eat today?');
	await page.getByRole('button', { name: 'Send' }).click();
	// Between the lookup and the answer, one line says the assistant is still at it.
	await expect(page.getByText('Thinking...')).toHaveCount(1);
	await expect(page.getByRole('button', { name: 'Thinking...' })).toBeVisible();
	answer.resolve();
	await expect(page.getByText('You had a Greek yogurt.')).toBeVisible();
	await expect(page.getByText('Thinking...')).toHaveCount(0);
	// The lookup is one line, which opens to say what was read.
	await page.getByRole('button', { name: 'Checked: diary' }).click();
	await expect(page.getByText(/Read your diary/)).toBeVisible();

	// The device answered the call, and the server only ever saw the result.
	const last = bodies.at(-1)!;
	expect(last.today).toBe(today);
	const read = last.messages
		.flatMap((m) => m.parts)
		.find((part) => part.type === 'tool-readFoodEntries');
	expect(read?.output).toMatchObject({
		days: [{ date: today, entries: [{ name: 'Greek yogurt', kcal: 97.5 }], totals: { kcal: 97.5 } }]
	});
});

test('trying again after a confirmed entry keeps the entry, so it is not proposed twice', async ({
	page
}) => {
	type Body = {
		messages: { parts: { type: string; output?: { logged?: boolean; meal?: string } }[] }[];
	};
	const bodies: Body[] = [];
	const text = (delta: string) =>
		stream(
			{ type: 'start' },
			{ type: 'start-step' },
			{ type: 'text-start', id: 't' },
			{ type: 'text-delta', id: 't', delta },
			{ type: 'text-end', id: 't' },
			{ type: 'finish-step' },
			{ type: 'finish' }
		);
	const replies = [
		stream(
			{ type: 'start' },
			{ type: 'start-step' },
			{
				type: 'tool-input-available',
				toolCallId: 'call_1',
				toolName: 'createFoodEntry',
				input: {
					name: 'Greek yogurt',
					meal: 'Breakfast',
					quantityG: 150,
					energyKcal_100g: 65,
					carbohydratesG_100g: 4,
					fatG_100g: 0.4,
					proteinsG_100g: 10
				}
			},
			{ type: 'finish-step' },
			{ type: 'finish' }
		),
		{ status: 500, headers: CORS, body: 'nope' },
		text('All set.')
	];
	await page.route(`${API}/api/chat`, async (route) => {
		if (route.request().method() === 'OPTIONS')
			return route.fulfill({ status: 204, headers: CORS });
		bodies.push(route.request().postDataJSON());
		await route.fulfill(replies[bodies.length - 1]);
	});

	await signUp(page);
	await openChat(page);
	await page.getByPlaceholder('Tell me what you ate...').fill('I ate yogurt');
	await page.getByRole('button', { name: 'Send' }).click();
	// The card starts on the model's meal, and logs the one the user picks.
	const meal = page.getByLabel('Meal', { exact: true });
	await expect(meal).toHaveText('Breakfast');
	await meal.click();
	await page.getByRole('option', { name: 'Dinner' }).click();
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await page.getByRole('button', { name: 'Try again' }).click();

	await expect(page.getByText('All set.')).toBeVisible();
	await expect(page.getByText('Logged', { exact: true })).toBeVisible();
	// Asking again from scratch could log the food twice.
	await expect(page.getByRole('button', { name: 'Copy reply' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Regenerate reply' })).toBeHidden();
	expect(bodies[2].messages.flatMap((message) => message.parts)).toContainEqual(
		expect.objectContaining({
			type: 'tool-createFoodEntry',
			output: expect.objectContaining({ logged: true, meal: 'Dinner' })
		})
	);
});

test('foods proposed together are logged with one tap, without the one the user leaves out', async ({
	page
}) => {
	type Output = { logged: boolean; meal: string | null };
	type Body = { messages: { parts: { type: string; output?: Output }[] }[] };
	const bodies: Body[] = [];
	const food = (toolCallId: string, name: string) => ({
		type: 'tool-input-available',
		toolCallId,
		toolName: 'createFoodEntry',
		input: { ...yogurt, name, meal: 'Breakfast' }
	});
	const replies = [
		stream(
			{ type: 'start' },
			{ type: 'start-step' },
			food('call_1', 'Greek yogurt'),
			food('call_2', 'Banana'),
			food('call_3', 'Coffee'),
			{ type: 'finish-step' },
			{ type: 'finish' }
		),
		stream(
			{ type: 'start' },
			{ type: 'start-step' },
			{ type: 'text-start', id: 't' },
			{ type: 'text-delta', id: 't', delta: 'All set.' },
			{ type: 'text-end', id: 't' },
			{ type: 'finish-step' },
			{ type: 'finish' }
		)
	];
	await page.route(`${API}/api/chat`, async (route) => {
		if (route.request().method() === 'OPTIONS')
			return route.fulfill({ status: 204, headers: CORS });
		bodies.push(route.request().postDataJSON());
		await route.fulfill(replies[bodies.length - 1]);
	});

	await signUp(page);
	await openChat(page);
	await page.getByPlaceholder('Tell me what you ate...').fill('yogurt, a banana and coffee');
	await page.getByRole('button', { name: 'Send' }).click();

	await expect(page.getByRole('button', { name: 'Log 3' })).toBeVisible();
	await page.getByRole('checkbox', { name: 'Coffee' }).click();
	const meal = page.getByLabel('Meal', { exact: true });
	await expect(meal).toHaveText('Breakfast');
	await meal.click();
	await page.getByRole('option', { name: 'Dinner' }).click();
	await page.getByRole('button', { name: 'Log 2' }).click();

	await expect(page.getByText('All set.')).toBeVisible();
	await expect(page.getByText('Left out: Coffee')).toBeVisible();
	// The model hears about every food, in one request.
	expect(bodies).toHaveLength(2);
	expect(
		bodies[1].messages
			.flatMap(({ parts }) => parts)
			.filter(({ type }) => type === 'tool-createFoodEntry')
			.map(({ output }) => output)
	).toEqual([
		{ logged: true, meal: 'Dinner' },
		{ logged: true, meal: 'Dinner' },
		{ logged: false, meal: null }
	]);

	await page.goto(`/food-diary/${new Date().toLocaleDateString('en-CA')}`);
	await openGroup(page, 'Dinner');
	await expect(page.getByText('Greek yogurt')).toBeVisible();
	await expect(page.getByText('Banana')).toBeVisible();
	await expect(page.getByText('Coffee')).toHaveCount(0);
});

test('the chat saves a recipe, blocks a second one with the same name, and logs it', async ({
	page
}) => {
	await page.route(`${API}/api/chat`, async (route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
		const { messages } = request.postDataJSON() as {
			messages: {
				role: string;
				parts: { type: string; text?: string; output?: { id: string } }[];
			}[];
		};
		const recipeId = messages
			.flatMap(({ parts }) => parts)
			.find(({ type }) => type === 'tool-createRecipe')?.output?.id;
		const call = messages.at(-1)?.parts.some(({ text }) => text?.startsWith('Log'))
			? { toolName: 'logRecipe', input: { recipeId, meal: 'Lunch' } }
			: { toolName: 'createRecipe', input: { name: 'Yogurt bowl', ingredients: [yogurt] } };
		const start = [{ type: 'start' }, { type: 'start-step' }];
		const end = [{ type: 'finish-step' }, { type: 'finish' }];
		await route.fulfill(
			messages.at(-1)?.role === 'user'
				? stream(
						...start,
						{
							type: 'tool-input-available',
							toolCallId: crypto.randomUUID(),
							...call
						},
						...end
					)
				: stream(
						...start,
						{ type: 'text-start', id: 't' },
						{ type: 'text-delta', id: 't', delta: 'All done.' },
						{ type: 'text-end', id: 't' },
						...end
					)
		);
	});

	await signUp(page);
	await openChat(page);
	const ask = async (text = 'Save my yogurt bowl') => {
		await page.getByPlaceholder('Tell me what you ate...').fill(text);
		await page.getByRole('button', { name: 'Send' }).click();
	};
	const save = page.getByRole('button', { name: 'Save recipe' });

	await ask();
	await save.click();
	await expect(page.getByText('All done.')).toBeVisible();
	await expect(page.getByText('Saved', { exact: true })).toBeVisible();

	await ask();
	await expect(save).toBeDisabled();
	await expect(page.getByText('You already have a recipe named “Yogurt bowl”')).toBeVisible();
	await page.getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByText('Cancelled')).toBeVisible();

	// 150 g of yogurt is 98 kcal, so one and a half portions are 146.
	await ask('Log my yogurt bowl');
	await page.getByRole('button', { name: 'Half a portion more' }).click();
	await expect(page.getByText('1.5×')).toBeVisible();
	await expect(page.getByLabel('Meal', { exact: true })).toHaveText('Lunch');
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await expect(page.getByText('1.5× · Lunch')).toBeVisible();
	await expect(page.getByText('146 kcal · 225 g')).toBeVisible();

	await page.goto('/food-diary/recipes');
	await expect(page.getByText('Yogurt bowl')).toHaveCount(1);
});

test('the chat logs an activity, reads it back, changes it and deletes it', async ({ page }) => {
	const today = new Date().toLocaleDateString('en-CA');
	type Read = { days: { entries: { id: string; name: string; calories: number }[] }[] };
	type Body = { messages: { role: string; parts: { type: string; output?: unknown }[] }[] };
	const reads: Read[] = [];

	await page.route(`${API}/api/chat`, async (route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
		const { messages } = request.postDataJSON() as Body;
		const last = messages.at(-1)!;
		const asked = JSON.stringify(messages.findLast((message) => message.role === 'user'));
		const read = last.parts.find((part) => part.type === 'tool-readActivityEntries')?.output as
			| Read
			| undefined;

		const start = [{ type: 'start' }, { type: 'start-step' }];
		const end = [{ type: 'finish-step' }, { type: 'finish' }];
		const call = (toolName: string, input: object) =>
			route.fulfill(
				stream(
					...start,
					{ type: 'tool-input-available', toolCallId: crypto.randomUUID(), toolName, input },
					...end
				)
			);
		if (/"output":\{"(logged|updated|deleted)"/.test(JSON.stringify(last)))
			return route.fulfill(
				stream(
					...start,
					{ type: 'text-start', id: 't' },
					{ type: 'text-delta', id: 't', delta: 'All done.' },
					{ type: 'text-end', id: 't' },
					...end
				)
			);
		if (asked.includes('I ran')) return call('createActivityEntry', { name: 'Run', calories: 320 });
		if (!read) return call('readActivityEntries', { from: today });
		reads.push(read);
		const { id } = read.days[0].entries[0];
		return asked.includes('make it 350')
			? call('updateActivityEntries', { edits: [{ id, calories: 350 }] })
			: call('deleteActivityEntries', { ids: [id] });
	});

	await signUp(page);
	await openChat(page);
	const send = async (text: string) => {
		await page.getByPlaceholder('Tell me what you ate...').fill(text);
		await page.getByRole('button', { name: 'Send' }).click();
	};

	await send('I ran, my watch says 320');
	await expect(page.getByText('320 kcal')).toBeVisible();
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await expect(page.getByText('All done.')).toHaveCount(1);

	await send('make it 350');
	await page.getByRole('button', { name: 'Update 1' }).click();
	await expect(page.getByText('All done.')).toHaveCount(2);

	await page.goto(`/food-diary/${today}`);
	await openGroup(page, 'Activity');
	await expect(page.getByRole('link', { name: 'Run 350' })).toBeVisible();

	await page.goto('/chat');
	await send('delete the run');
	await page.getByRole('button', { name: 'Delete 1' }).click();
	await expect(page.getByText('All done.').last()).toBeVisible();
	await page.goto(`/food-diary/${today}`);
	// Without entries there is nothing to open, only the link that adds one.
	await expect(page.getByRole('link', { name: 'Log activity' })).toBeVisible();
	await expect(page.getByRole('button', { name: /^Activity/ })).toHaveCount(0);

	// The model saw what the device holds, not what it proposed.
	expect(reads.map((read) => read.days[0].entries[0])).toMatchObject([
		{ name: 'Run', calories: 320 },
		{ name: 'Run', calories: 350 }
	]);
});

test('the chat history picker stays below its trigger and avoids raising the keyboard on touch', async ({
	browser
}) => {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true
	});
	const page = await context.newPage();

	// Mobile keyboards shrink visualViewport without shrinking dvh or innerHeight.
	await page.addInitScript(() => {
		let height = window.innerHeight;
		const listeners: Array<(event: Event) => void> = [];
		const fakeViewport = {
			get width() {
				return window.innerWidth;
			},
			get height() {
				return height;
			},
			get offsetLeft() {
				return 0;
			},
			get offsetTop() {
				return 0;
			},
			get pageLeft() {
				return 0;
			},
			get pageTop() {
				return 0;
			},
			get scale() {
				return 1;
			},
			addEventListener(type: string, listener: (event: Event) => void) {
				if (type === 'resize') listeners.push(listener);
			},
			removeEventListener(type: string, listener: (event: Event) => void) {
				const index = listeners.indexOf(listener);
				if (index >= 0) listeners.splice(index, 1);
			}
		};
		Object.defineProperty(window, 'visualViewport', {
			get: () => fakeViewport,
			configurable: true
		});
		(
			window as unknown as { __setKeyboardViewportHeight: (next: number) => void }
		).__setKeyboardViewportHeight = (next) => {
			height = next;
			listeners.forEach((listener) => listener(new Event('resize')));
		};
	});

	try {
		await signUp(page);
		await openChat(page);
		// Top safe-area inset on phones pushes the header and trigger down.
		await page.addStyleTag({ content: 'header { padding-top: 58px !important; }' });

		await page.getByRole('button', { name: 'Chat history' }).tap();

		const popover = page.locator('[data-slot="popover-content"]');
		const search = page.getByRole('searchbox', { name: 'Search chats' });
		await expect(popover).toBeVisible();
		await expect(search).not.toBeFocused();
		await expect(popover).toHaveAttribute('data-side', 'bottom');

		// Focusing search raises the phone keyboard and shrinks the visual viewport.
		await search.tap();
		await expect(search).toBeFocused();
		await page.evaluate(() =>
			(
				window as unknown as { __setKeyboardViewportHeight: (next: number) => void }
			).__setKeyboardViewportHeight(270)
		);

		await expect(popover).toHaveAttribute('data-side', 'bottom');
		await expect
			.poll(async () => Math.round((await popover.boundingBox())?.y ?? 0))
			.toBeGreaterThanOrEqual(150);
		await expect
			.poll(async () => {
				const box = await popover.boundingBox();
				return box ? Math.round(box.y + box.height) : Infinity;
			})
			.toBeLessThanOrEqual(270);
	} finally {
		await context.close();
	}
});

/** The smallest PNG, as a photo to attach. */
const PNG =
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('a message carries the photos picked together and pasted, up to four', async ({ page }) => {
	const bodies: { messages: { parts: { type: string; url?: string }[] }[] }[] = [];
	await page.route(`${API}/api/chat`, async (route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
		bodies.push(request.postDataJSON());
		await route.fulfill(
			stream(
				{ type: 'start' },
				{ type: 'text-start', id: 't' },
				{ type: 'text-delta', id: 't', delta: 'Nice lunch.' },
				{ type: 'text-end', id: 't' },
				{ type: 'finish' }
			)
		);
	});
	await page.route(`${API}/api/chat/images`, (route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill({ status: 201, headers: CORS, json: { id: crypto.randomUUID() } })
	);

	await signUp(page);
	await openChat(page);
	const photo = (name: string) => ({
		name,
		mimeType: 'image/png',
		buffer: Buffer.from(PNG, 'base64')
	});
	const picker = page.locator('input[type=file][multiple]');
	await picker.setInputFiles([photo('one.png'), photo('two.png'), photo('three.png')]);
	await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(3);
	await page.getByRole('button', { name: 'Remove two.png' }).click();

	// What the browser sends for a copied image, and the Android app for one from the keyboard.
	await page.getByPlaceholder('Tell me what you ate...').evaluate((box, png) => {
		const clipboardData = new DataTransfer();
		const bytes = Uint8Array.from(atob(png), (char) => char.charCodeAt(0));
		clipboardData.items.add(new File([bytes], 'pasted.png', { type: 'image/png' }));
		box.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
	}, PNG);
	await expect(page.getByRole('button', { name: 'Remove pasted.png' })).toBeVisible();

	await picker.setInputFiles([photo('four.png'), photo('five.png')]);
	await expect(page.getByText('You can send up to 4 images at a time.')).toBeVisible();
	await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(4);
	await expect(page.getByRole('button', { name: 'Remove five.png' })).toHaveCount(0);

	await page.getByRole('button', { name: 'Send' }).click();
	await expect(page.getByText('Nice lunch.')).toBeVisible();
	await expect(page.getByAltText('Attached by you')).toHaveCount(4);
	const urls = bodies[0].messages[0].parts.map((part) => part.url);
	expect(new Set(urls).size).toBe(4);
	expect(urls[0]).toMatch(/^chat-image:/);
});

test('a photo opens whole, before and after it is sent, and Back closes it', async ({ page }) => {
	await page.route(`${API}/api/chat`, (route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill(
					stream(
						{ type: 'start' },
						{ type: 'text-start', id: 't' },
						{ type: 'text-delta', id: 't', delta: 'Nice lunch.' },
						{ type: 'text-end', id: 't' },
						{ type: 'finish' }
					)
				)
	);
	await page.route(`${API}/api/chat/images`, (route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill({ status: 201, headers: CORS, json: { id: crypto.randomUUID() } })
	);
	await page.setViewportSize({ width: 390, height: 844 });
	await signUp(page);
	await openChat(page);

	// A long screenshot, far taller than the screen's own shape.
	const tall = await page.evaluate(() => {
		const canvas = document.createElement('canvas');
		canvas.width = 200;
		canvas.height = 1000;
		canvas.getContext('2d')?.fillRect(0, 0, 200, 1000);
		return canvas.toDataURL('image/png').split(',')[1];
	});
	await page.locator('input[type=file][multiple]').setInputFiles({
		name: 'tall.png',
		mimeType: 'image/png',
		buffer: Buffer.from(tall, 'base64')
	});
	const view = page.getByRole('button', { name: 'View photo' });
	const viewer = page.getByRole('dialog', { name: 'Photo' });
	await view.click();
	await expect(viewer.getByRole('img')).toBeInViewport({ ratio: 1 });
	const url = page.url();
	await page.evaluate(() => history.back());
	await expect(viewer).toBeHidden();
	await expect(page).toHaveURL(url);

	await page.getByRole('button', { name: 'Send' }).click();
	await expect(page.getByText('Nice lunch.')).toBeVisible();
	await view.click();
	await expect(viewer.getByRole('img')).toBeInViewport({ ratio: 1 });
	await expect(viewer.getByRole('button', { name: 'Done' })).toBeInViewport({ ratio: 1 });
	await viewer.getByRole('button', { name: 'Done' }).click();
	await expect(viewer).toBeHidden();
	await expect(page).toHaveURL(url);
});
