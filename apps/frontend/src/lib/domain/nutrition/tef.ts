import type { Row } from '@myfit/shared/client';
import { KCAL_PER_GRAM } from './constants.js';
import { forQuantity } from './portion.js';

/**
 * Thermic effect of food (TEF) as a share of each nutrient's energy, using midpoints of human
 * calorimetry ranges (protein 20–30%, carbs 5–10%, fat 0–3%, alcohol 10–30%).
 */
export const TEF_RATES = {
	protein: 0.25,
	carbs: 0.075,
	fat: 0.015,
	alcohol: 0.16
} as const;

/** Mixed-diet fallback used only when a logged food has calories but no macro values. */
export const FALLBACK_TEF_RATE = 0.1;

/** Upper bound on any single food's TEF as a share of its label calories, to guard against bad data. */
const MAX_ENTRY_TEF_RATE = 0.3;

export type TefFoodEntry = Pick<
	Row<'FoodEntry'>,
	'energyKcal_100g' | 'quantityG' | 'carbohydratesG_100g' | 'fatG_100g' | 'proteinsG_100g'
> & { alcoholG_100g?: number | null };

/** Thermic effect of logged food in kcal, broken down by source. Unrounded. */
export type TefBreakdown = {
	total: number;
	carbs: number;
	fat: number;
	protein: number;
	alcohol: number;
	/** Fallback TEF from entries that have calories but no logged macros. */
	other: number;
};

/** Thermic effect of food (kcal) from logged food entries, broken down by macro. */
export function calculateTef(entries: TefFoodEntry[]): TefBreakdown {
	const result: TefBreakdown = { total: 0, carbs: 0, fat: 0, protein: 0, alcohol: 0, other: 0 };

	for (const entry of entries) {
		if (entry.quantityG <= 0) continue;

		const kcal = Math.max(0, forQuantity(entry.energyKcal_100g, entry.quantityG));
		const carbsKcal =
			Math.max(0, forQuantity(entry.carbohydratesG_100g, entry.quantityG)) * KCAL_PER_GRAM.carbs;
		const fatKcal = Math.max(0, forQuantity(entry.fatG_100g, entry.quantityG)) * KCAL_PER_GRAM.fat;
		const proteinKcal =
			Math.max(0, forQuantity(entry.proteinsG_100g, entry.quantityG)) * KCAL_PER_GRAM.protein;
		const alcoholKcal =
			Math.max(0, forQuantity(entry.alcoholG_100g ?? 0, entry.quantityG)) * KCAL_PER_GRAM.alcohol;

		const macroKcal = carbsKcal + fatKcal + proteinKcal + alcoholKcal;
		if (macroKcal > 0) {
			const carbs = carbsKcal * TEF_RATES.carbs;
			const fat = fatKcal * TEF_RATES.fat;
			const protein = proteinKcal * TEF_RATES.protein;
			const alcohol = alcoholKcal * TEF_RATES.alcohol;
			const raw = carbs + fat + protein + alcohol;
			const cap = kcal > 0 ? kcal * MAX_ENTRY_TEF_RATE : raw;
			const scale = raw > cap ? cap / raw : 1;

			result.carbs += carbs * scale;
			result.fat += fat * scale;
			result.protein += protein * scale;
			result.alcohol += alcohol * scale;
			result.total += raw * scale;
		} else if (kcal > 0) {
			const fallback = kcal * FALLBACK_TEF_RATE;
			result.other += fallback;
			result.total += fallback;
		}
	}

	return result;
}
