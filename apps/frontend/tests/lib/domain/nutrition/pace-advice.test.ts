import { describe, expect, it } from 'vitest';
import { advisedKgPerWeek, paceAdvice } from '#lib/domain/nutrition/pace-advice.js';
import { kgToKcal } from '#lib/domain/nutrition/weight-change.js';

const metrics = { bodyweight: 80, bodyweightUnit: 'kg' } as const;

/** The advice for a pace, for a body whose goal stays high enough unless `calorieGoal` says so. */
const advice = (
	kgPerWeek: number,
	{ calorieGoal = 2500, ...body }: Partial<typeof metrics> & { calorieGoal?: number } = {}
) =>
	paceAdvice({
		metrics: { ...metrics, ...body },
		weeklyCaloricChange: kgToKcal(kgPerWeek),
		calorieGoal
	})?.kind;

describe('losing weight', () => {
	it('is fine up to 1% of bodyweight a week', () => {
		expect(advice(-0.8)).toBeUndefined();
		expect(advice(-0.9)).toBe('fast');
	});

	it('is never advised above 1 kg a week, however heavy the person', () => {
		const heavy = { bodyweight: 140 as 80 };
		expect(advice(-1, heavy)).toBeUndefined();
		expect(advice(-1.1, heavy)).toBe('fast');
	});

	it('mentions gallstones only above 1.5 kg a week', () => {
		expect(advice(-1.5)).toBe('fast');
		expect(advice(-1.6)).toBe('gallstones');
	});

	it('puts the most serious advice first', () => {
		expect(advice(-0.5, { calorieGoal: 1199 })).toBe('low-goal');
		expect(advice(-0.9, { calorieGoal: 1199 })).toBe('low-goal');
		expect(advice(-1.6, { calorieGoal: 1199 })).toBe('gallstones');
		expect(advice(-1.6, { calorieGoal: 799 })).toBe('very-low-goal');
		expect(advice(-0.5, { calorieGoal: 1200 })).toBeUndefined();
	});
});

describe('gaining weight', () => {
	it('is fine up to 500 kcal a day over what is burned, whatever the bodyweight', () => {
		for (const bodyweight of [50, 80, 140]) {
			const body = { bodyweight: bodyweight as 80 };
			expect(advice(0.4, body)).toBeUndefined();
			expect(advice(0.5, body)).toBe('fast');
		}
	});
});

it('says nothing about staying the same, even for a small body with a low goal', () => {
	expect(advice(0, { calorieGoal: 1100 })).toBeUndefined();
});

it('never warns about the pace it advises', () => {
	for (let bodyweight = 80; bodyweight <= 330; bodyweight++) {
		const body = { ...metrics, bodyweight, bodyweightUnit: 'lb' as const };
		for (const [direction, sign] of [
			['loss', -1],
			['gain', 1]
		] as const) {
			const weeklyCaloricChange = kgToKcal(sign * advisedKgPerWeek(body, direction));
			expect(paceAdvice({ metrics: body, weeklyCaloricChange, calorieGoal: 2500 })).toBeNull();
		}
	}
});

it('gives the advised pace in the steps the slider has, in kg for any unit', () => {
	expect(advisedKgPerWeek(metrics, 'loss')).toBe(0.8);
	expect(advisedKgPerWeek({ ...metrics, bodyweight: 75 }, 'loss')).toBe(0.7);
	expect(advisedKgPerWeek({ ...metrics, bodyweight: 176, bodyweightUnit: 'lb' }, 'loss')).toBe(0.8);
	expect(advisedKgPerWeek(metrics, 'gain')).toBe(0.4);
});
