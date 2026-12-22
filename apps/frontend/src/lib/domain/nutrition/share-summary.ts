import type { FoodEntryWithMeal, Row } from '@myfit/shared/client';
import { KCAL_PER_GRAM } from './constants.js';
import { macroGramTargets, type MacroGramTargets } from './macro-targets.js';
import { micronutrientSummary, type MicronutrientRow } from './micronutrients.js';
import { totalMacros, type Macros } from './portion.js';
import { calculateDailyNutritionStats, type DailyNutritionStats } from './stats.js';
import {
	calorieStatus,
	goalDirection,
	type GoalDirection,
	type NutritionStatus
} from './status.js';

/** Protein is a floor: on target at 95% or more (DESIGN.md). */
const PROTEIN_FLOOR_RATIO = 0.95;

export type ShareMealSummary = {
	id: string;
	/** Null for entries not assigned to a meal; the UI supplies the translated label. */
	name: string | null;
	kcal: number;
	/** Share of total calories eaten (0 to 1). */
	percent: number;
	carbsG: number;
	fatG: number;
	proteinG: number;
	/** Macro shares of this meal's calories (each 0 to 1). */
	carbsShare: number;
	fatShare: number;
	proteinShare: number;
};

export type ShareActivityItem = Pick<
	Row<'ActivityEntry'>,
	'id' | 'name' | 'quantity' | 'quantityUnit' | 'calories' | 'systemGenerated'
>;

export type DayShareSummary = {
	eaten: Macros;
	target: number | null;
	goal: GoalDirection;
	status: NutritionStatus;
	proteinMet: boolean;
	macroTargets: MacroGramTargets;
	stats: DailyNutritionStats | null;
	caloriesBurned: number;
	micronutrients: MicronutrientRow[];
	microFloors: { met: number; total: number };
	microCeilingsPassed: number;
	mealShares: ShareMealSummary[];
	activities: ShareActivityItem[];
};

type BuildDayShareSummaryArgs = {
	foodEntries: FoodEntryWithMeal[];
	activityEntries: ShareActivityItem[];
	meals: Pick<Row<'Meal'>, 'id' | 'name'>[];
	macroMetrics: Row<'MacroMetrics'> | null;
	macroTargets: Row<'MacroTargets'> | null;
	finished: boolean;
};

function groupMeals(foodEntries: FoodEntryWithMeal[], meals: Pick<Row<'Meal'>, 'id' | 'name'>[]) {
	const groups: { id: string; name: string | null; entries: FoodEntryWithMeal[] }[] = meals.map(
		(meal) => ({ id: meal.id, name: meal.name, entries: [] })
	);

	for (const entry of foodEntries) {
		const mealId = entry.meal?.id ?? null;
		const existing = mealId
			? groups.find((group) => group.id === mealId)
			: groups.find((group) => group.name === null);

		if (existing) {
			existing.entries.push(entry);
		} else {
			groups.push({
				id: mealId ?? 'ungrouped',
				name: entry.meal?.name ?? null,
				entries: [entry]
			});
		}
	}

	return groups.filter((group) => group.entries.length > 0);
}

/**
 * Pure summary powering every card on `/food-diary/[date]/share`.
 * Keeps the exact judgment rules from `DESIGN.md`: protein is a 95% floor,
 * micronutrients only report met floors and passed ceilings, and days without
 * a goal never invent targets.
 */
export function buildDayShareSummary({
	foodEntries,
	activityEntries,
	meals,
	macroMetrics,
	macroTargets,
	finished
}: BuildDayShareSummaryArgs): DayShareSummary {
	const weeklyCaloricChange = macroTargets?.weeklyCaloricChange ?? 0;
	const goal = goalDirection(weeklyCaloricChange);
	const stats = macroMetrics
		? calculateDailyNutritionStats({
				metrics: macroMetrics,
				weeklyCaloricChange,
				foodEntries,
				activityEntries
			})
		: null;

	const eaten = totalMacros(foodEntries);
	const target = stats?.calorieGoal ?? null;
	const status: NutritionStatus =
		target === null
			? { kind: 'neutral' }
			: calorieStatus({ consumed: eaten.kcal, target, goal, finished });

	const gramTargets = macroGramTargets(macroTargets, target);
	const proteinMet =
		gramTargets.proteinG !== null &&
		gramTargets.proteinG > 0 &&
		eaten.proteinG >= gramTargets.proteinG * PROTEIN_FLOOR_RATIO;

	const caloriesBurned = activityEntries.reduce((sum, entry) => sum + entry.calories, 0);
	const micronutrients = micronutrientSummary(foodEntries, macroMetrics, target);

	let floorsTotal = 0;
	let floorsMet = 0;
	let ceilingsPassed = 0;
	for (const row of micronutrients) {
		if (row.reference === null) continue;
		if (row.limit === 'floor') {
			floorsTotal += 1;
			if (row.status.kind === 'on-target') floorsMet += 1;
		} else if (row.status.kind === 'off-target') {
			ceilingsPassed += 1;
		}
	}

	const mealShares: ShareMealSummary[] = groupMeals(foodEntries, meals).map((group) => {
		const totals = totalMacros(group.entries);
		const carbsKcal = totals.carbsG * KCAL_PER_GRAM.carbs;
		const fatKcal = totals.fatG * KCAL_PER_GRAM.fat;
		const proteinKcal = totals.proteinG * KCAL_PER_GRAM.protein;
		const macroKcal = carbsKcal + fatKcal + proteinKcal;
		return {
			id: group.id,
			name: group.name,
			kcal: totals.kcal,
			percent: eaten.kcal > 0 ? totals.kcal / eaten.kcal : 0,
			carbsG: totals.carbsG,
			fatG: totals.fatG,
			proteinG: totals.proteinG,
			carbsShare: macroKcal > 0 ? carbsKcal / macroKcal : 0,
			fatShare: macroKcal > 0 ? fatKcal / macroKcal : 0,
			proteinShare: macroKcal > 0 ? proteinKcal / macroKcal : 0
		};
	});

	return {
		eaten,
		target,
		goal,
		status,
		proteinMet,
		macroTargets: gramTargets,
		stats,
		caloriesBurned,
		micronutrients,
		microFloors: { met: floorsMet, total: floorsTotal },
		microCeilingsPassed: ceilingsPassed,
		mealShares,
		activities: activityEntries
	};
}
