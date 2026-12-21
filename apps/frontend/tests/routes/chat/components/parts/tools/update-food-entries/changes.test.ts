import { describe, expect, it } from 'vitest';
import type {
	EntryState,
	PlannedUpdate
} from '#lib/features/assistant/tools/update-food-entries.js';
import { changesOf } from '#routes/(app)/(protected)/chat/components/parts/tools/update-food-entries/changes.js';

const oats: EntryState = {
	name: 'Oats',
	quantityG: 100,
	kcal: 380,
	eatenAt: new Date(2026, 10, 11, 8, 30),
	meal: 'Breakfast',
	carbsG: 62,
	fatG: 7,
	proteinG: 13,
	extras: { fiberG_100g: 10 }
};

const update = (
	after: Partial<EntryState>,
	changes: PlannedUpdate['changes'] = {}
): PlannedUpdate => ({
	id: 'oats',
	before: oats,
	after: { ...oats, ...after },
	changes
});

describe('changesOf', () => {
	it('lists only what changes', () => {
		expect(changesOf(update({ quantityG: 2500, kcal: 9500 }))).toEqual([
			{ label: 'Quantity', before: '100 g', after: '2,500 g' },
			{ label: 'Calories', before: '380 kcal', after: '9,500 kcal' }
		]);
	});

	it('keeps one decimal on small amounts', () => {
		expect(changesOf(update({ quantityG: 0.5 }))[0]).toMatchObject({ after: '0.5 g' });
	});

	it('formats macro grams and optional nutrients like other amounts', () => {
		expect(changesOf(update({ carbsG: 1234.5678, extras: { fiberG_100g: 1234.5678 } }))).toEqual([
			{ label: 'Carbs /100 g', before: '62 g', after: '1,235 g' },
			{ label: 'Fiber', before: '10 g', after: '1,234.568 g' }
		]);
	});

	it('shows a removed optional nutrient as a dash', () => {
		expect(changesOf(update({ extras: { fiberG_100g: null } }))).toEqual([
			{ label: 'Fiber', before: '10 g', after: '—' }
		]);
	});

	it('shows the meal only when the edit moves it', () => {
		expect(changesOf(update({ meal: null }))).toEqual([]);
		expect(changesOf(update({ meal: null }, { mealId: null }))).toEqual([
			{ label: 'Meal', before: 'Breakfast', after: 'No meal' }
		]);
	});

	it('is empty when nothing changes', () => {
		expect(changesOf(update({}))).toEqual([]);
	});
});
