import { describe, expect, it } from 'vitest';
import {
	averageBalance,
	movingAverage,
	type DayBalance
} from '#lib/domain/nutrition/calorie-balance.js';

/** A finished day of a cut of 0.5 kg a week, against a goal of 2,000 kcal. */
const day = (eaten: number, overrides: Partial<DayBalance> = {}): DayBalance => ({
	day: '2026-12-01',
	finished: true,
	eaten,
	goal: 2000,
	burned: 2550,
	weeklyCaloricChange: -3850,
	status: { kind: 'neutral' },
	...overrides
});

describe('averageBalance', () => {
	it('keeps a week on target when two of its days went over', () => {
		const week = [1800, 1800, 1800, 1800, 1800, 2300, 2300].map((eaten) => day(eaten));

		const average = averageBalance(week);

		expect(average?.eaten).toBeCloseTo(1942.857, 2);
		expect(average?.goal).toBe(2000);
		expect(average?.burned).toBe(2550);
		expect(average?.status).toEqual({ kind: 'on-target' });
	});

	it('flags a week that is over on average, by the rule a single day follows', () => {
		const week = [1900, 1900, 1900, 2300, 2300, 2300, 2300].map((eaten) => day(eaten));

		expect(averageBalance(week)?.status).toMatchObject({ kind: 'off-target', direction: 'over' });
	});

	it('leaves days without food out instead of counting them as zero', () => {
		const average = averageBalance([day(1900), null, day(1900), day(1900), null, day(1900), null]);

		expect(average).toMatchObject({ days: 4, eaten: 1900, status: { kind: 'on-target' } });
	});

	it('gives no verdict with fewer than 4 of 7 days logged', () => {
		const average = averageBalance([day(2500), null, day(2500), null, null, day(2500), null]);

		expect(average).toMatchObject({ days: 3, eaten: 2500, status: { kind: 'neutral' } });
	});

	it('asks for the same share of a longer stretch', () => {
		const month = (logged: number) =>
			Array.from({ length: 30 }, (_, i) => (i < logged ? day(1900) : null));

		expect(averageBalance(month(17))?.status).toEqual({ kind: 'neutral' });
		expect(averageBalance(month(18))?.status).toEqual({ kind: 'on-target' });
	});

	it('leaves out the day in progress', () => {
		const average = averageBalance([day(1900), day(400, { finished: false })]);

		expect(average).toMatchObject({ days: 1, eaten: 1900 });
	});

	it('averages only what was eaten when no day has a goal', () => {
		const noGoal = { goal: null, burned: null };
		const average = averageBalance([1800, 2000, 2200, 2400].map((eaten) => day(eaten, noGoal)));

		expect(average).toMatchObject({ days: 4, eaten: 2100, goal: null, burned: null });
		expect(average?.status).toEqual({ kind: 'neutral' });
	});

	it('leaves out days from before the goal was set', () => {
		const average = averageBalance([day(3000, { goal: null, burned: null }), day(1900)]);

		expect(average).toMatchObject({ days: 1, eaten: 1900, goal: 2000 });
	});

	it('judges by the latest goal when it changed from a cut to a bulk', () => {
		const bulk = { weeklyCaloricChange: 2100 };
		// 110% of the goal is over on a cut and on target on a bulk.
		const week = [day(2200), day(2200), day(2200), day(2200, bulk)];

		expect(averageBalance(week)?.status).toEqual({ kind: 'on-target' });
	});

	it('is null without a finished day', () => {
		expect(averageBalance([null, null])).toBeNull();
		expect(averageBalance([day(400, { finished: false })])).toBeNull();
	});
});

describe('movingAverage', () => {
	it('averages the 7 days up to each of the last days', () => {
		const days = [1400, 1000, 1000, 1000, 1000, 1000, 1000, 1700].map((eaten) => day(eaten));

		const averages = movingAverage(days, 2);

		expect(averages[0]?.eaten).toBeCloseTo(1057.143, 2);
		expect(averages[1]?.eaten).toBe(1100);
	});

	it('has a gap where fewer than 4 of the 7 days were logged', () => {
		const days = [null, null, null, null, day(1900), day(1900), day(1900), day(1900)];

		expect(movingAverage(days, 2)).toEqual([null, expect.objectContaining({ days: 4 })]);
	});
});
