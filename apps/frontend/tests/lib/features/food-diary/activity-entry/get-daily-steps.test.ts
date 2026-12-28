import { CalendarDate } from '@internationalized/date';
import { beforeEach, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { noDepends } from '#lib/data/dependencies.js';
import { getDailySteps } from '#lib/features/food-diary/activity-entry/queries/get-daily-steps.js';
import { freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

const add = (id: string, day: number, quantity: number, quantityUnit: string, generated = true) =>
	db.orm.activityEntry.create({
		id,
		userId,
		name: id,
		performedAt: new Date(2026, 2, day),
		calories: 100,
		quantity,
		quantityUnit,
		systemGenerated: generated
	});

beforeEach(async () => {
	db = await freshDb(userId);
});

it('gives every day of the range its saved steps, and null without a count', async () => {
	await add('before', 8, 1000, 'steps');
	await add('first', 9, 6210, 'steps');
	await add('last', 11, 7842, 'steps');
	await add('after', 12, 2000, 'steps');

	const days = await getDailySteps(noDepends, {
		userId,
		from: new CalendarDate(2026, 3, 9),
		to: new CalendarDate(2026, 3, 11)
	});

	expect(days).toEqual([
		{ day: '2026-03-09', steps: 6210 },
		{ day: '2026-03-10', steps: null },
		{ day: '2026-03-11', steps: 7842 }
	]);
});

it('counts neither a fixed amount nor an activity the user logged as steps', async () => {
	await add('fixed', 9, 1, 'day');
	await add('logged', 9, 500, 'steps', false);

	const day = new CalendarDate(2026, 3, 9);

	expect(await getDailySteps(noDepends, { userId, from: day, to: day })).toEqual([
		{ day: '2026-03-09', steps: null }
	]);
});
