import type { NutritionData } from '@myfit/shared/nutrition';
import { defaultPortion } from '#lib/domain/nutrition/serving.js';
import { momentOnDay } from '../../_common/day-bounds.js';
import type { FoodEntryFormSchema } from '../../food-entry/model/schema.js';

export function nutritionDataToFoodEntryFormData(
	nutritionData: NutritionData,
	date?: string,
	mealId?: string | null
): FoodEntryFormSchema {
	return {
		...nutritionData,
		...defaultPortion(nutritionData),
		eatenAt: momentOnDay(date),
		mealId
	};
}
