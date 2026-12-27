import { expect, it } from 'vitest';
import { summarizeRecipeLog } from '#lib/features/assistant/tools/recipe/log.js';

it('tells the model what was logged, in the portions and meal the user chose', () => {
	const shared = { eatenAt: new Date(), preferredUnit: 'g' as const };
	const oats = {
		...shared,
		productName: 'Rolled oats',
		quantityG: 120,
		energyKcal_100g: 370,
		carbohydratesG_100g: 60,
		fatG_100g: 7,
		proteinsG_100g: 13
	};
	const yogurt = {
		...shared,
		productName: 'Greek yogurt',
		quantityG: 225,
		energyKcal_100g: 65,
		carbohydratesG_100g: 4,
		fatG_100g: 0.4,
		proteinsG_100g: 10
	};
	const chosen = { recipeName: 'Overnight oats', portions: 1.5, meal: 'Breakfast' };

	expect(summarizeRecipeLog([oats, yogurt], chosen)).toEqual({
		...chosen,
		logged: true,
		cancelled: false,
		notFound: false,
		totals: { kcal: 590.3, carbsG: 81, fatG: 9.3, proteinG: 38.1 },
		foods: [
			{ name: 'Rolled oats', quantityG: 120, kcal: 444 },
			{ name: 'Greek yogurt', quantityG: 225, kcal: 146 }
		]
	});
});
