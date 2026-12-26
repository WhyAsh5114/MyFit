import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { saveGoal, toGoal } from '#lib/features/food-diary/goal/save-goal.js';
import type { Goal, GoalChanges } from '#lib/features/food-diary/goal/schema.js';
import { freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

const goal = {
	body: {
		bodyweight: 80,
		bodyweightUnit: 'kg',
		height: 180,
		heightUnit: 'cm',
		gender: 'Male',
		age: 30,
		bodyFatPercentage: 18
	},
	activity: { adjustmentType: 'Static', staticCalories: 200 },
	weightChange: { weeklyCaloricChange: -2310 },
	macros: { quantifier: 'Percentage', carbsG: 30, fatG: 30, proteinG: 40 }
} satisfies Goal;

const save = (changes: GoalChanges) =>
	db.transaction(['macroMetrics', 'activityPreferences', 'macroTargets'], (tx) =>
		saveGoal(tx, userId, changes)
	);
const rows = async () => ({
	metrics: await db.orm.macroMetrics.where({ userId }).all(),
	activity: await db.orm.activityPreferences.where({ userId }).all(),
	targets: await db.orm.macroTargets.where({ userId }).all()
});
const counts = async () => {
	const { metrics, activity, targets } = await rows();
	return [metrics.length, activity.length, targets.length];
};

beforeEach(async () => {
	db = await freshDb(userId);
});

/** The goal as the pages read it: the latest row of each table. */
const saved = async () => {
	const { metrics, activity, targets } = await rows();
	return toGoal({
		macroMetrics: metrics.at(-1) ?? null,
		activityPreferences: activity.at(-1) ?? null,
		macroTargets: targets.at(-1) ?? null
	});
};

describe('saveGoal', () => {
	it('saves every part, and the pages read them back', async () => {
		await save(goal);
		expect(await counts()).toEqual([1, 1, 1]);
		expect(await saved()).toEqual(goal);
	});

	it('saves a body without body fat', async () => {
		const body = { ...goal.body, bodyFatPercentage: null };
		await save({ body });
		expect((await saved()).body).toEqual(body);
	});

	it('fills in the other parts with their defaults the first time', async () => {
		await save({ body: goal.body });
		expect(await counts()).toEqual([1, 1, 1]);
		expect(await saved()).toEqual({
			body: goal.body,
			activity: { adjustmentType: 'Manual', staticCalories: null },
			weightChange: { weeklyCaloricChange: 0 },
			macros: goal.macros
		});
	});

	it('leaves the body empty until it is given', async () => {
		await save({ activity: goal.activity });
		expect(await counts()).toEqual([0, 1, 1]);
		expect(await saved()).toMatchObject({ body: null, activity: goal.activity });
	});

	it('adds a row only for the part that changed', async () => {
		await save(goal);
		await save(goal);
		expect(await counts()).toEqual([1, 1, 1]);
		await save({ body: { ...goal.body, bodyweight: 79.5 } });
		expect(await counts()).toEqual([2, 1, 1]);
	});

	it('keeps the macros when the weight change is saved, though they share a row', async () => {
		const macros = { quantifier: 'Absolute' as const, carbsG: 200, fatG: 70, proteinG: null };
		await save({ ...goal, macros });
		await db.orm.macroTargets.where({ userId }).update({ effectiveFrom: new Date(0) });
		await save({ weightChange: { weeklyCaloricChange: 770 } });
		const { targets } = await rows();
		expect(targets).toHaveLength(2);
		expect(targets.find((row) => row.weeklyCaloricChange === 770)).toMatchObject(macros);
	});

	it('drops the fixed amount when activity is no longer fixed', async () => {
		await save({ activity: { adjustmentType: 'Manual', staticCalories: 200 } });
		const { activity } = await rows();
		expect(activity[0]).toMatchObject({ adjustmentType: 'Manual', staticCalories: null });
	});
});
