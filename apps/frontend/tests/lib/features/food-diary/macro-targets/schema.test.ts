import { describe, expect, it } from 'vitest';
import { macroTargetsSchema } from '#lib/features/food-diary/macro-targets/schema.js';

type Macros = { proteinG: number | null; carbsG: number | null; fatG: number | null };

const accepts = (macros: Macros, quantifier: 'Percentage' | 'Absolute' = 'Percentage') =>
	macroTargetsSchema.safeParse({ ...macros, quantifier }).success;

describe('macroTargetsSchema', () => {
	it('takes every split into tenths of a percent that adds up to 100', () => {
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
	])('rejects %s than 100%', (_, macros) => {
		expect(accepts(macros)).toBe(false);
	});

	it('leaves the rest open when a macro has no target', () => {
		expect(accepts({ proteinG: 40, carbsG: null, fatG: 30 })).toBe(true);
		expect(accepts({ proteinG: 60, carbsG: null, fatG: 50 })).toBe(false);
	});

	it('takes any amounts in grams', () => {
		expect(accepts({ proteinG: 150, carbsG: 200, fatG: 70 }, 'Absolute')).toBe(true);
	});
});
