import type { MyUITools } from '@myfit/api';
import type { FoodPart } from '../../chat/group-parts.js';
import { findMealByName } from '../_common/find-meal.js';
import { parseLocalDateTime, whenLabel } from '../_common/local-time.js';

/** A food on the card. `answer` is `null` until the user logs it or leaves it out. */
export type ProposedFood = {
	toolCallId: string;
	input: MyUITools['createFoodEntry']['input'];
	answer: MyUITools['createFoodEntry']['output'] | null;
};

/** The foods whose values have fully arrived. A call that failed proposes nothing. */
export const proposedFoods = (parts: FoodPart[]): ProposedFood[] =>
	parts.flatMap((part): ProposedFood[] => {
		const { toolCallId } = part;
		if (part.state === 'input-available') return [{ toolCallId, input: part.input, answer: null }];
		if (part.state === 'output-available')
			return [{ toolCallId, input: part.input, answer: part.output }];
		return [];
	});

/**
 * Where the card stands. It asks while any food is unanswered. `active` is false once the user sent
 * a message instead, which skips the foods still open.
 */
export function foodsStatus(foods: ProposedFood[], active: boolean) {
	const open = foods.some(({ answer }) => !answer);
	if (open && active) return 'asking';
	if (foods.some(({ answer }) => answer?.logged)) return 'done';
	return open ? 'skipped' : 'cancelled';
}

/** Foods eaten together. The user picks one meal for all of them. */
export type FoodSection = {
	key: string;
	/** The proposed meal's id, or `null` when it is none of the user's meals. */
	mealId: string | null;
	meal: string | null;
	/** `null` for "now". */
	eatenAt: Date | null;
	foods: ProposedFood[];
};

/**
 * The foods by meal and time, in the order the model gave them. A logged food goes under the meal it
 * was logged in, which can differ from the proposed one.
 */
export function foodSections(
	foods: ProposedFood[],
	meals: { id: string; name: string }[]
): FoodSection[] {
	const sections = new Map<string, FoodSection>();
	for (const food of foods) {
		const meal = food.answer?.logged ? food.answer.meal : food.input.meal;
		const known = findMealByName(meals, meal);
		const name = known?.name ?? (food.answer?.logged ? food.answer.meal : null);
		const eatenAt = parseLocalDateTime(food.input.eatenAt);
		const key = JSON.stringify([name, eatenAt && whenLabel(eatenAt)]);
		const section = sections.get(key);
		if (section) section.foods.push(food);
		else sections.set(key, { key, mealId: known?.id ?? null, meal: name, eatenAt, foods: [food] });
	}
	return [...sections.values()];
}
