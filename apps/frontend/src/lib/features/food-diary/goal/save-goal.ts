import type { IdbOrmTransaction } from '@prisma-idb/client-idb/client';
import type { Contract, Row } from '@myfit/shared/client';
import {
	activitySchema,
	macrosSchema,
	weightChangeSchema,
	type Goal,
	type GoalChanges
} from './schema.js';

type Tx = IdbOrmTransaction<Contract, 'macroMetrics' | 'activityPreferences' | 'macroTargets'>;

const metricsOf = (from: Omit<Row<'MacroMetrics'>, 'id' | 'userId' | 'effectiveFrom'>) => ({
	bodyweight: from.bodyweight,
	bodyweightUnit: from.bodyweightUnit,
	height: from.height,
	heightUnit: from.heightUnit,
	gender: from.gender,
	age: from.age,
	bodyFatPercentage: from.bodyFatPercentage
});

const activityOf = (from: Omit<Row<'ActivityPreferences'>, 'id' | 'userId' | 'effectiveFrom'>) => ({
	adjustmentType: from.adjustmentType,
	staticCalories: from.adjustmentType === 'Static' ? from.staticCalories : null
});

type SavedGoal = {
	macroMetrics: Row<'MacroMetrics'> | null;
	activityPreferences: Row<'ActivityPreferences'> | null;
	macroTargets: Row<'MacroTargets'> | null;
};

/** The saved rows as the parts the user sets, with the defaults for a part never saved. */
export const toGoal = ({ macroMetrics, activityPreferences, macroTargets }: SavedGoal): Goal => ({
	body: macroMetrics && metricsOf(macroMetrics),
	activity: activityPreferences ? activityOf(activityPreferences) : activitySchema.parse({}),
	// Weight change and macros share a row.
	weightChange: macroTargets
		? { weeklyCaloricChange: macroTargets.weeklyCaloricChange }
		: weightChangeSchema.parse({}),
	macros: macroTargets
		? {
				quantifier: macroTargets.quantifier,
				carbsG: macroTargets.carbsG,
				fatG: macroTargets.fatG,
				proteinG: macroTargets.proteinG
			}
		: macrosSchema.parse({})
});

/** Whether every value of `next` is already in `saved`. */
const isSaved = <T extends object>(next: T, saved: T | null) =>
	saved !== null && (Object.keys(next) as (keyof T)[]).every((key) => next[key] === saved[key]);

/**
 * Saves the changed parts of the goal and keeps the rest as they are. A row is added only when it
 * differs from its latest one, and is effective from now, so earlier days keep the goal they had.
 * The first save also writes the defaults of the parts not set yet, so the diary has macro targets.
 *
 * Run it in a transaction over the three stores, so a goal is never half saved.
 */
export async function saveGoal(tx: Tx, userId: string, changes: GoalChanges) {
	const macroMetrics = await tx.macroMetrics
		.where({ userId })
		.orderBy({ effectiveFrom: 'desc' })
		.first();
	const activityPreferences = await tx.activityPreferences
		.where({ userId })
		.orderBy({ effectiveFrom: 'desc' })
		.first();
	const macroTargets = await tx.macroTargets
		.where({ userId })
		.orderBy({ effectiveFrom: 'desc' })
		.first();
	const goal = { ...toGoal({ macroMetrics, activityPreferences, macroTargets }), ...changes };

	if (goal.body && !isSaved(goal.body, macroMetrics)) {
		await tx.macroMetrics.create({ ...goal.body, userId });
	}
	const activity = activityOf(goal.activity);
	if (!isSaved(activity, activityPreferences)) {
		await tx.activityPreferences.create({ ...activity, userId });
	}
	const targets = { ...goal.weightChange, ...goal.macros };
	if (!isSaved(targets, macroTargets)) await tx.macroTargets.create({ ...targets, userId });
}
