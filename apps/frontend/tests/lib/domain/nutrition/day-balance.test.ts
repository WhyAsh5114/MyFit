import type { Row } from '@myfit/shared/client';
import { describe, expect, it } from 'vitest';
import { dayBalance } from '#lib/domain/nutrition/day-balance.js';

// BMR ≈ 1,853.632.
const metrics = {
	bodyweight: 80,
	bodyweightUnit: 'kg',
	height: 180,
	heightUnit: 'cm',
	age: 30,
	bodyFatPercentage: 15,
	gender: 'Male'
} as Row<'MacroMetrics'>;

/** One food of `kcal` calories without macros. Its thermic effect adds a flat 10% of it to the goal. */
const eaten = (kcal: number) => [
	{
		energyKcal_100g: kcal,
		quantityG: 100,
		proteinsG_100g: 0,
		carbohydratesG_100g: 0,
		fatG_100g: 0
	}
];

const CUT = -3500;
const BULK = 2100;

const balance = (weeklyCaloricChange: number, kcal: number, burned: number[], finished = false) =>
	dayBalance({
		metrics,
		weeklyCaloricChange,
		foodEntries: eaten(kcal),
		activityEntries: burned.map((calories) => ({ calories })),
		finished
	});

describe('dayBalance', () => {
	it('adds every activity to what is left, in full', () => {
		const before = balance(CUT, 1000, [200]);
		const after = balance(CUT, 1000, [200, 320]);

		expect(before?.left).toBeCloseTo(653.632, 2);
		expect(after?.left).toBeCloseTo(973.632, 2);
	});

	it('brings a cut back from over to within its goal', () => {
		// The goal is 1,523.6 before the activity and 1,823.6 after.
		expect(balance(CUT, 1700, [])?.status).toMatchObject({ kind: 'off-target', direction: 'over' });
		expect(balance(CUT, 1700, [])?.left).toBeLessThan(0);
		expect(balance(CUT, 1700, [300])?.status).toEqual({ kind: 'neutral' });
	});

	it('does not flag a bulk that is a little over, as a cut would be', () => {
		// The goal is 2,408.6.
		expect(balance(BULK, 2550, [])?.left).toBeLessThan(0);
		expect(balance(BULK, 2550, [])?.status).toEqual({ kind: 'neutral' });
	});

	it('can put a finished bulk under its goal, and only once the day is finished', () => {
		expect(balance(BULK, 2350, [], true)?.status).toEqual({ kind: 'on-target' });
		expect(balance(BULK, 2350, [600], true)?.status).toMatchObject({ direction: 'under' });
		expect(balance(BULK, 2350, [600])?.status).toEqual({ kind: 'neutral' });
	});

	it('is null without body metrics, since there is no goal', () => {
		expect(
			dayBalance({
				metrics: null,
				weeklyCaloricChange: CUT,
				foodEntries: [],
				activityEntries: [{ calories: 100 }],
				finished: false
			})
		).toBeNull();
	});
});
