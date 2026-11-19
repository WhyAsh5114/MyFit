// Throwaway: worst-case data for the break-ui sweep. Delete after the sweep.
import { expect, test, type Page, type Route } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { API, MAIL, OUT_DIR, WEB } from './support/env.js';
import { settle } from '../e2e/support/settle.js';

const CORS = {
	'access-control-allow-origin': WEB,
	'access-control-allow-credentials': 'true',
	'access-control-allow-headers': 'content-type',
	'access-control-allow-methods': 'POST, OPTIONS'
};

const FOODS: Record<string, object> = {
	milk: {
		name: 'Amul Taaza Homogenised Toned Milk (Pouch) – 500 ml, Pasteurised',
		brands: 'Amul',
		meal: 'Breakfast',
		quantityG: 2500,
		energyKcal_100g: 58,
		carbohydratesG_100g: 4.7,
		fatG_100g: 3,
		proteinsG_100g: 3.1,
		calciumMg_100g: 120,
		vitaminB12Mcg_100g: 0.4,
		vitaminDIU_100g: 4
	},
	paneer: {
		name: 'पनीर बटर मसाला (रेस्टोरेंट स्टाइल)',
		brands: 'Nestlé, Nestlé India, Maggi, Nestlé Professional',
		meal: 'Lunch',
		quantityG: 350,
		energyKcal_100g: 212.3456,
		carbohydratesG_100g: 9.8765,
		fatG_100g: 16.4321,
		proteinsG_100g: 8.1234,
		sodiumMg_100g: 690,
		saturatedFatG_100g: 9.5,
		fiberG_100g: 1.7,
		ironMg_100g: 1.2
	},
	water: {
		name: 'Water',
		meal: 'Lunch',
		quantityG: 500,
		energyKcal_100g: 0,
		carbohydratesG_100g: 0,
		fatG_100g: 0,
		proteinsG_100g: 0
	},
	oil: {
		name: 'Olive oil',
		meal: 'Dinner',
		quantityG: 0.5,
		energyKcal_100g: 884,
		carbohydratesG_100g: 0,
		fatG_100g: 100,
		proteinsG_100g: 0
	},
	pizza: {
		name: 'Pepperoni pizza',
		meal: 'Dinner',
		quantityG: 1100,
		energyKcal_100g: 266,
		carbohydratesG_100g: 33,
		fatG_100g: 10,
		proteinsG_100g: 11,
		potassiumMg_100g: 180
	}
};

async function mockChat(page: Page) {
	await page.route(`${API}/api/chat/title`, (route: Route) =>
		route.request().method() === 'OPTIONS'
			? route.fulfill({ status: 204, headers: CORS })
			: route.fulfill({
					status: 200,
					headers: { ...CORS, 'content-type': 'application/json' },
					body: JSON.stringify({ title: 'Worst case' })
				})
	);
	await page.route(`${API}/api/chat`, (route: Route) => {
		const request = route.request();
		if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
		const { messages } = request.postDataJSON() as {
			messages: { role: string; parts: { type: string; text?: string }[] }[];
		};
		const last = messages.at(-1);
		const userText = last?.parts.map((p) => p.text ?? '').join(' ') ?? '';
		const chunks =
			last?.role === 'user' && FOODS[userText]
				? [
						{
							type: 'tool-input-available',
							toolCallId: `c-${userText}`,
							toolName: 'createFoodEntry',
							input: FOODS[userText]
						}
					]
				: [
						{ type: 'text-start', id: 't' },
						{ type: 'text-delta', id: 't', delta: 'Logged.' },
						{ type: 'text-end', id: 't' }
					];
		const body = [
			{ type: 'start' },
			{ type: 'start-step' },
			...chunks,
			{ type: 'finish-step' },
			{ type: 'finish' }
		]
			.map((c) => `data: ${JSON.stringify(c)}\n\n`)
			.concat('data: [DONE]\n\n')
			.join('');
		return route.fulfill({
			status: 200,
			headers: {
				...CORS,
				'content-type': 'text/event-stream',
				'x-vercel-ai-ui-message-stream': 'v1'
			},
			body
		});
	});
}

test('break the core screens', async ({ page }, testInfo) => {
	const dir = join(OUT_DIR, 'break', testInfo.project.name);
	mkdirSync(dir, { recursive: true });
	const shot = (id: string) => page.screenshot({ path: join(dir, `${id}.png`), fullPage: true });
	const go = async (path: string) => {
		await page.goto(path);
		await settle(page);
	};
	const today = new Date().toLocaleDateString('en-CA');
	const diary = `/food-diary/${today}`;

	// Sign up with a long display name.
	const email = `break-${crypto.randomUUID()}@example.test`;
	await go('/login');
	await page.getByLabel('Email').fill(email);
	await page.getByRole('button', { name: 'Continue' }).click();
	await page.getByRole('heading', { name: 'Enter verification code' }).waitFor();
	let code: string | undefined;
	await expect
		.poll(async () => {
			const res = await fetch(`${MAIL}/otp?email=${encodeURIComponent(email)}`);
			code = res.ok ? ((await res.json()) as { code: string }).code : undefined;
			return code;
		})
		.toBeTruthy();
	await page.getByRole('textbox').fill(code ?? '');
	await page.getByRole('button', { name: 'Verify' }).click();
	await page.getByLabel('Name').fill('Alexandria Catherine Montgomery-Fitzgerald');
	await page.getByRole('button', { name: 'Submit' }).click();
	await page.waitForURL(/dashboard/);

	// Empty day, no goal.
	await go(diary);
	await shot('diary-no-goal');
	await page.getByRole('button', { name: 'Micronutrients' }).click();
	await settle(page);
	await shot('diary-no-goal-micros');

	// Goal set.
	await go('/food-diary/goals/metrics');
	await page.getByLabel('Bodyweight').fill('80');
	await page.getByLabel('Height').fill('180');
	await page.getByLabel('Age').fill('30');
	await page.getByLabel('Body fat').fill('18');
	await page.getByText('Male', { exact: true }).click();
	await page.getByRole('button', { name: 'Save' }).click();
	await page.waitForURL(/goals$/);
	await go('/food-diary/goals/targets');
	await page.getByRole('button', { name: 'Save' }).click();
	await page.waitForURL(/goals$/);

	// Log the worst-case foods through the chat, as real entries arrive.
	await mockChat(page);
	for (const key of Object.keys(FOODS)) {
		await go('/chat');
		await page.getByPlaceholder('Tell me what you ate...').fill(key);
		await page.getByRole('button', { name: 'Send' }).click();
		await page.getByRole('button', { name: 'Log', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0);
	}
	await shot('chat-after-logging');

	const pages = async (suffix: string) => {
		await go(diary);
		await shot(`diary${suffix}`);
		await page.getByRole('button', { name: /Micronutrients|माइक्रोन्यूट्रिएंट/ }).click();
		await settle(page);
		await shot(`diary-micros${suffix}`);
		await go(`${diary}/add-food`);
		await shot(`add-food${suffix}`);
		await go('/dashboard');
		await shot(`dashboard${suffix}`);
		await go('/food-diary/goals');
		await shot(`goals${suffix}`);
		await go('/food-diary/goals/meals');
		await shot(`meals${suffix}`);
	};

	await pages('');
	await page.setViewportSize({ width: 320, height: 700 });
	await pages('-320');
	await page.setViewportSize({ width: 390, height: 844 });
	await page.context().addCookies([{ name: 'PARAGLIDE_LOCALE', value: 'hi', url: WEB }]);
	await pages('-hi');
	await page.context().addCookies([{ name: 'PARAGLIDE_LOCALE', value: 'en', url: WEB }]);
	await page.addInitScript(() => {
		document.addEventListener('DOMContentLoaded', () => {
			document.documentElement.style.fontSize = '200%';
		});
	});
	await pages('-bigtext');
});
