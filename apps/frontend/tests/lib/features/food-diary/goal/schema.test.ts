import { describe, expect, it } from 'vitest';
import { activitySchema, bodySchema, macrosSchema } from '#lib/features/food-diary/goal/schema.js';

const body = {
	bodyweight: 70.5,
	bodyweightUnit: 'kg',
	height: 175.5,
	heightUnit: 'cm',
	gender: 'Female',
	age: 30,
	bodyFatPercentage: 22.5
};

const errorsOf = (
	result: ReturnType<typeof bodySchema.safeParse | typeof activitySchema.safeParse>
) => result.error?.issues.map(({ path, message }) => [path[0], message]);

describe('body metrics', () => {
	it('take parts of a kilogram, centimetre and percent', () => {
		expect(bodySchema.parse(body)).toEqual(body);
	});

	it.each(['bodyweight', 'height', 'gender', 'age'])('ask for %s while it is empty', (field) => {
		expect(errorsOf(bodySchema.safeParse({ ...body, [field]: '' }))).toEqual([[field, 'Required']]);
	});

	it('can leave body fat empty', () => {
		expect(bodySchema.parse({ ...body, bodyFatPercentage: null })).toEqual({
			...body,
			bodyFatPercentage: null
		});
		expect(
			bodySchema.parse({ ...body, bodyFatPercentage: undefined }).bodyFatPercentage
		).toBeNull();
	});
});

describe('activity', () => {
	it('asks for an amount only when it is fixed', () => {
		expect(errorsOf(activitySchema.safeParse({ adjustmentType: 'Static' }))).toEqual([
			['staticCalories', 'Required']
		]);
		expect(
			errorsOf(activitySchema.safeParse({ adjustmentType: 'Static', staticCalories: 0 }))
		).toHaveLength(1);
		expect(
			errorsOf(activitySchema.safeParse({ adjustmentType: 'Static', staticCalories: 200 }))
		).toBeUndefined();
		expect(errorsOf(activitySchema.safeParse({ adjustmentType: 'Dynamic' }))).toBeUndefined();
	});
});

describe('macro targets', () => {
	type Macros = { proteinG: number | null; carbsG: number | null; fatG: number | null };
	const accepts = (macros: Macros, quantifier: 'Percentage' | 'Absolute' = 'Percentage') =>
		macrosSchema.safeParse({ ...macros, quantifier }).success;

	it('take every split into tenths of a percent that adds up to 100', () => {
		const rejected: Macros[] = [];
		for (let carbs = 0; carbs <= 1000; carbs += 7) {
			for (let fat = 0; fat <= 1000 - carbs; fat += 3) {
				const macros = { proteinG: (1000 - carbs - fat) / 10, carbsG: carbs / 10, fatG: fat / 10 };
				if (!accepts(macros)) rejected.push(macros);
			}
		}
		expect(rejected).toEqual([]);
	});

	it.each([
		['more', { proteinG: 40, carbsG: 40, fatG: 40 }],
		['a tenth more', { proteinG: 40.1, carbsG: 30, fatG: 30 }],
		['a tenth less', { proteinG: 39.9, carbsG: 30, fatG: 30 }]
	])('reject %s than 100%', (_, macros) => {
		expect(accepts(macros)).toBe(false);
	});

	it('leave the rest open when a macro has no target', () => {
		expect(accepts({ proteinG: 40, carbsG: null, fatG: 30 })).toBe(true);
		expect(accepts({ proteinG: 60, carbsG: null, fatG: 50 })).toBe(false);
	});

	it('take any amounts in grams', () => {
		expect(accepts({ proteinG: 150, carbsG: 200, fatG: 70 }, 'Absolute')).toBe(true);
	});
});
