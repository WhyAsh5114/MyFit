import type { MyUITools } from '@myfit/api';
import {
	foodEntryFormSchema,
	type FoodEntryFormSchema
} from '#lib/features/food-diary/food-entry/model/schema.js';

/** Turns a food proposed by the model into the entry to log, in the meal and at the time on its card. */
export function foodInputToFormData(
	input: MyUITools['createFoodEntry']['input'],
	{ mealId, eatenAt }: { mealId: string | null; eatenAt: Date }
): FoodEntryFormSchema {
	return foodEntryFormSchema.parse({
		...input,
		productName: input.name,
		brands: input.brands ?? null,
		eatenAt,
		servingSize: null,
		servingQuantity: null,
		preferredUnit: 'g',
		mealId
	});
}
