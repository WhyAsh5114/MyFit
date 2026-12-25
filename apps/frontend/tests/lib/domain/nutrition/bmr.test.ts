import { describe, expect, it } from 'vitest';
import { calculateBMR } from '#lib/domain/nutrition/bmr.js';

const male = {
	bodyweight: 80,
	bodyweightUnit: 'kg',
	height: 180,
	heightUnit: 'cm',
	age: 30,
	gender: 'Male'
} as const;

describe('calculateBMR', () => {
	it('uses the male formula', () => {
		// 88.362 + 13.397×80 + 4.799×180 − 5.677×30
		expect(calculateBMR(male)).toBeCloseTo(1853.632);
	});

	it('uses the female formula', () => {
		const female = { ...male, bodyweight: 60, height: 165, age: 25 };
		// 447.593 + 9.247×60 + 3.098×165 − 4.33×25
		expect(calculateBMR({ ...female, gender: 'Female' })).toBeCloseTo(1405.333);
	});

	it('ignores body fat, which the Harris-Benedict equation has no term for', () => {
		const withBodyFat = { ...male, bodyFatPercentage: 40 };
		expect(calculateBMR(withBodyFat)).toBe(calculateBMR(male));
	});

	it('gives the same result in pounds and inches', () => {
		// 100 lb is 45.3592 kg, and 70 in is 177.8 cm.
		const imperial = {
			...male,
			bodyweight: 100,
			bodyweightUnit: 'lb',
			height: 70,
			heightUnit: 'in'
		} as const;
		const metric = { ...male, bodyweight: 45.3592, height: 177.8 };
		expect(calculateBMR(imperial)).toBeCloseTo(calculateBMR(metric)!);
	});

	it.each(['bodyweight', 'height', 'age'] as const)('is null when %s is missing', (field) => {
		expect(calculateBMR({ ...male, [field]: NaN })).toBeNull();
	});

	it('is null until a gender is chosen, instead of guessing one', () => {
		// The form's value before the user picks.
		expect(calculateBMR({ ...male, gender: '' as 'Male' | 'Female' })).toBeNull();
	});
});
