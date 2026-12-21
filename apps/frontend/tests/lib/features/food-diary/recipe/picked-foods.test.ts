import { describe, expect, it } from 'vitest';
import { historyFoodKey } from '#lib/domain/food-history/rank.js';
import { pickedIngredientId } from '#lib/features/food-diary/recipe/picked-foods.js';

const bigMac = { id: 'i1', productName: 'Big Mac', brands: null };
const oats = { id: 'i2', productName: 'Rolled oats', brands: 'Quaker' };

describe('pickedIngredientId', () => {
	it('marks only the database food that was added, not others with the same name', () => {
		const picks = new Map([['database:off-1', 'i1']]);
		expect(pickedIngredientId({ database: 'off-1' }, picks, [bigMac])).toBe('i1');
		expect(pickedIngredientId({ database: 'off-2' }, picks, [bigMac])).toBeUndefined();
	});

	it('forgets a pick whose ingredient was removed from the recipe', () => {
		const picks = new Map([['database:off-1', 'i1']]);
		expect(pickedIngredientId({ database: 'off-1' }, picks, [oats])).toBeUndefined();
	});

	it('marks one of your foods by its name and brand, as Your foods groups them', () => {
		const key = historyFoodKey({ productName: 'rolled OATS', brands: 'quaker' });
		expect(pickedIngredientId({ history: key }, new Map(), [bigMac, oats])).toBe('i2');
	});

	it('does not mark one of your foods for a database food of the same name', () => {
		const picks = new Map([['database:off-1', 'i1']]);
		const key = historyFoodKey(bigMac);
		expect(pickedIngredientId({ history: key }, picks, [bigMac])).toBeUndefined();
	});

	it('never marks a database food from a name alone', () => {
		expect(pickedIngredientId({ database: 'off-1' }, new Map(), [bigMac])).toBeUndefined();
	});
});
