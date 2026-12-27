import { describe, expect, it } from 'vitest';
import {
	foodSections,
	foodsStatus,
	proposedFoods,
	type ProposedFood
} from '#lib/features/assistant/tools/food-entry/create-many.js';

const input = (name: string, rest: Partial<ProposedFood['input']> = {}) => ({
	name,
	quantityG: 100,
	energyKcal_100g: 150,
	carbohydratesG_100g: 1,
	fatG_100g: 10,
	proteinsG_100g: 12,
	...rest
});
const food = (
	name: string,
	rest: Partial<ProposedFood['input']> = {},
	answer: ProposedFood['answer'] = null
): ProposedFood => ({ toolCallId: name, input: input(name, rest), answer });

const logged = { logged: true, meal: 'Lunch' };
const refused = { logged: false, meal: null };
const meals = [
	{ id: 'b', name: 'Breakfast' },
	{ id: 'l', name: 'Lunch' }
];

describe('proposedFoods', () => {
	it('leaves out a food that is still arriving and one that failed', () => {
		const foods = proposedFoods([
			{
				type: 'tool-createFoodEntry',
				toolCallId: '1',
				state: 'input-available',
				input: input('Eggs')
			},
			{
				type: 'tool-createFoodEntry',
				toolCallId: '2',
				state: 'output-available',
				input: input('Toast'),
				output: logged
			},
			{
				type: 'tool-createFoodEntry',
				toolCallId: '3',
				state: 'output-error',
				input: undefined,
				errorText: 'Invalid'
			},
			{ type: 'tool-createFoodEntry', toolCallId: '4', state: 'input-streaming', input: undefined }
		]);
		expect(foods).toEqual([
			{ toolCallId: '1', input: input('Eggs'), answer: null },
			{ toolCallId: '2', input: input('Toast'), answer: logged }
		]);
	});
});

describe('foodsStatus', () => {
	it.each([
		['asking', 'one food is still open', [null, logged], true],
		['done', 'some were logged and some left out', [logged, refused], true],
		['done', 'some were logged before the user moved on', [logged, null], false],
		['skipped', 'the user moved on without logging any', [null, refused], false],
		['cancelled', 'every food was turned down', [refused, refused], true]
	])('is %s when %s', (status, _when, answers, active) => {
		const foods = answers.map((answer, index) => food(String(index), {}, answer));
		expect(foodsStatus(foods, active)).toBe(status);
	});
});

describe('foodSections', () => {
	it('groups foods by meal, in the order they were given', () => {
		const eggs = food('Eggs', { meal: 'Breakfast' });
		const dal = food('Dal', { meal: 'lunch' });
		const toast = food('Toast', { meal: 'Breakfast' });
		expect(foodSections([eggs, dal, toast], meals)).toMatchObject([
			{ mealId: 'b', meal: 'Breakfast', eatenAt: null, foods: [eggs, toast] },
			{ mealId: 'l', meal: 'Lunch', eatenAt: null, foods: [dal] }
		]);
	});

	it('keeps the same meal on two days apart', () => {
		const sections = foodSections(
			[
				food('Eggs', { meal: 'Breakfast', eatenAt: '2026-05-01T08:00' }),
				food('Oats', { meal: 'Breakfast', eatenAt: '2026-05-02T08:00' })
			],
			meals
		);
		expect(sections.map(({ eatenAt }) => eatenAt)).toEqual([
			new Date('2026-05-01T08:00'),
			new Date('2026-05-02T08:00')
		]);
	});

	it('puts foods in meals the user does not have together, under no meal', () => {
		expect(foodSections([food('Eggs', { meal: 'Brunch' }), food('Toast')], meals)).toMatchObject([
			{ mealId: null, meal: null, foods: [{}, {}] }
		]);
	});

	it('puts a logged food under the meal it was logged in, even one deleted since', () => {
		const eggs = food('Eggs', { meal: 'Breakfast' }, logged);
		const toast = food('Toast', { meal: 'Breakfast' }, { logged: true, meal: 'Supper' });
		expect(foodSections([eggs, toast], meals)).toMatchObject([
			{ mealId: 'l', meal: 'Lunch', foods: [eggs] },
			{ mealId: null, meal: 'Supper', foods: [toast] }
		]);
	});
});
