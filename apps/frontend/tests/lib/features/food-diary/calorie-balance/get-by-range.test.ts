import { CalendarDate } from '@internationalized/date';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { noDepends } from '#lib/data/dependencies.js';
import { everyDay, finishedDays } from '#lib/features/food-diary/calorie-balance/days.js';
import { getCalorieBalanceByRange } from '#lib/features/food-diary/calorie-balance/queries/get-by-range.js';
import { foodEntry, freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;
let n = 0;

/** Noon, local time, on a day of March 2026. */
const noon = (day: number) => new Date(2026, 2, day, 12);

const eat = (day: number, kcal: number) =>
	db.orm.foodEntry.create(
		foodEntry(userId, { id: `f${n++}`, eatenAt: noon(day), energyKcal_100g: kcal })
	);
/** 80 kg, 180 cm, 30, male: a BMR of about 1,853.6. */
const setBody = (day: number, bodyweight = 80) =>
	db.orm.macroMetrics.create({
		id: `m${n++}`,
		userId,
		effectiveFrom: noon(day),
		bodyweight,
		bodyweightUnit: 'kg',
		height: 180,
		heightUnit: 'cm',
		bodyFatPercentage: null,
		age: 30,
		gender: 'Male'
	});
const read = (from: number, to: number) =>
	getCalorieBalanceByRange(noDepends, {
		userId,
		from: new CalendarDate(2026, 3, from),
		to: new CalendarDate(2026, 3, to)
	});

beforeEach(async () => {
	n = 0;
	vi.useFakeTimers({ now: noon(20), toFake: ['Date'] });
	db = await freshDb(userId);
});
afterEach(() => {
	vi.useRealTimers();
});

describe('getCalorieBalanceByRange', () => {
	it('gives each day with food its total and its own goal', async () => {
		await setBody(1);
		await eat(10, 1000);
		await eat(10, 1000);
		await eat(12, 2500);

		const days = await read(9, 12);

		expect(days.map(({ day, eaten }) => [day, eaten])).toEqual([
			['2026-03-10', 2000],
			['2026-03-12', 2500]
		]);
		// BMR, and 10% of what was eaten for digesting it.
		expect(days[0].goal).toBeCloseTo(2053.632, 2);
		expect(days[0].status).toEqual({ kind: 'on-target' });
		expect(days[1].goal).toBeCloseTo(2103.632, 2);
		expect(days[1].status).toMatchObject({ kind: 'off-target', direction: 'over' });
	});

	it('leaves out food from the days around the range', async () => {
		await eat(9, 100);
		await eat(10, 200);
		await eat(11, 300);

		expect((await read(10, 10)).map((day) => day.eaten)).toEqual([200]);
	});

	it('keeps the goal a day had when the body changes later', async () => {
		await setBody(1);
		await setBody(11, 90);
		await eat(10, 0);
		await eat(11, 0);

		const [before, after] = await read(10, 11);

		expect(before.goal).toBeCloseTo(1853.632, 2);
		expect(after.goal).toBeGreaterThan(1900);
	});

	it('has no goal for a day before the body was set', async () => {
		await setBody(12);
		await eat(10, 500);

		expect(await read(10, 10)).toMatchObject([{ goal: null, burned: null, eaten: 500 }]);
	});

	it('counts logged and fixed activity, though the fixed amount is not saved yet', async () => {
		await setBody(1);
		await db.orm.activityPreferences.create({
			id: 'p',
			userId,
			effectiveFrom: noon(1),
			adjustmentType: 'Static',
			staticCalories: 200
		});
		await db.orm.activityEntry.create({
			id: 'run',
			userId,
			name: 'Run',
			performedAt: noon(10),
			calories: 300,
			quantity: 1,
			quantityUnit: 'activity',
			systemGenerated: false
		});
		await eat(10, 0);

		expect((await read(10, 10))[0].goal).toBeCloseTo(2353.632, 2);
	});

	it('does not judge today for being under', async () => {
		await setBody(1);
		await eat(20, 500);

		expect(await read(20, 20)).toMatchObject([{ finished: false, status: { kind: 'neutral' } }]);
	});
});

describe('finishedDays', () => {
	it('ends on a finished day', () => {
		const { from, to } = finishedDays(new CalendarDate(2026, 3, 10), 7);

		expect([from.toString(), to.toString()]).toEqual(['2026-03-04', '2026-03-10']);
	});

	it('ends yesterday when the day is today or later', () => {
		expect(finishedDays(new CalendarDate(2026, 3, 20), 7).to.toString()).toBe('2026-03-19');
		expect(finishedDays(new CalendarDate(2026, 3, 25), 7).to.toString()).toBe('2026-03-19');
	});
});

it('lists every day of the range, with null where nothing was logged', async () => {
	await eat(10, 500);
	const range = { from: new CalendarDate(2026, 3, 9), to: new CalendarDate(2026, 3, 11) };

	const days = everyDay(await getCalorieBalanceByRange(noDepends, { userId, ...range }), range);

	expect(days).toEqual([null, expect.objectContaining({ day: '2026-03-10' }), null]);
});
