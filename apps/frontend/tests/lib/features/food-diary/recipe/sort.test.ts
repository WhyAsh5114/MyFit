import { describe, expect, it } from 'vitest';
import { byName } from '#lib/features/food-diary/recipe/sort.js';

describe('byName', () => {
	it('orders recipes by name, ignoring case and accents', () => {
		const names = ['Éclair', 'apple pie', 'Banana bread'].map((name) => ({ name }));
		expect(names.toSorted(byName).map((r) => r.name)).toEqual([
			'apple pie',
			'Banana bread',
			'Éclair'
		]);
	});
});
