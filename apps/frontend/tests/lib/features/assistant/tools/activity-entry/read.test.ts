import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { generatedActivityId } from '#lib/domain/nutrition/generated-activity.js';
import { areStepsCounted } from '#lib/features/assistant/tools/activity-entry/create.js';
import { readActivityEntries } from '#lib/features/assistant/tools/activity-entry/read.js';
import { activityFormToActivityEntry } from '#lib/features/food-diary/activity-entry/model/mapper.js';
import { freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

const log = (day: number, name: string, calories: number, hour = 18) =>
	db.orm.activityEntry.create({
		id: name,
		...activityFormToActivityEntry({ name, calories }, new Date(2026, 9, day, hour, 5, 30), userId)
	});

const setPreferences = (
	day: number,
	adjustmentType: 'Manual' | 'Static' | 'Dynamic',
	staticCalories: number | null = null
) =>
	db.orm.activityPreferences.create({
		userId,
		adjustmentType,
		staticCalories,
		effectiveFrom: new Date(2026, 9, day)
	});

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 31, 12) });
	db = await freshDb(userId);
});
afterEach(() => vi.useRealTimers());

describe('readActivityEntries', () => {
	it('lists what the user logged on every day in the range, and a day with nothing is empty', async () => {
		await log(29, 'Run', 320);
		await log(29, 'Swim', 200, 7);

		const { days } = await readActivityEntries(userId, { from: '2026-10-29', to: '2026-10-30' });

		expect(days).toEqual([
			{
				date: '2026-10-29',
				stepsCounted: false,
				daily: null,
				entries: [
					{ id: 'Swim', time: '07:05', name: 'Swim', calories: 200 },
					{ id: 'Run', time: '18:05', name: 'Run', calories: 320 }
				],
				totalCalories: 520
			},
			{
				date: '2026-10-30',
				stepsCounted: false,
				daily: null,
				entries: [],
				totalCalories: 0
			}
		]);
	});

	it('counts the fixed amount from Goals even on a day the diary has not saved it for', async () => {
		await setPreferences(30, 'Static', 250);
		await log(30, 'Run', 320);

		const { days } = await readActivityEntries(userId, { from: '2026-10-29', to: '2026-11-01' });

		expect(days.map((day) => [day.date, day.daily, day.totalCalories])).toEqual([
			['2026-10-29', null, 0],
			['2026-10-30', { calories: 250, steps: null }, 570],
			['2026-10-31', { calories: 250, steps: null }, 250],
			// Tomorrow hasn't started, so it has no activity yet, as in the diary.
			['2026-11-01', null, 0]
		]);
	});

	it('keeps the steps apart from logged activities and says that steps count', async () => {
		await setPreferences(30, 'Dynamic');
		await db.orm.activityEntry.create({
			id: generatedActivityId(userId, '2026-10-30'),
			userId,
			name: 'Daily steps',
			performedAt: new Date(2026, 9, 30),
			calories: 210,
			quantity: 6000,
			quantityUnit: 'steps',
			systemGenerated: true
		});
		await log(30, 'Swim', 200);

		const { days } = await readActivityEntries(userId, { from: '2026-10-30' });

		expect(days[0]).toMatchObject({
			stepsCounted: true,
			daily: { calories: 210, steps: 6000 },
			entries: [{ id: 'Swim' }],
			totalCalories: 410
		});
	});

	it('refuses a range the model can act on', async () => {
		await expect(
			readActivityEntries(userId, { from: '2026-10-31', to: '2026-10-30' })
		).rejects.toThrow('before the first');
		await expect(
			readActivityEntries(userId, { from: '2026-09-01', to: '2026-10-31' })
		).rejects.toThrow('at most 31 days');
	});
});

describe('areStepsCounted', () => {
	it("follows the preferences of the activity's own day", async () => {
		await setPreferences(10, 'Dynamic');
		await setPreferences(20, 'Manual');

		expect(await areStepsCounted(userId, new Date(2026, 9, 5, 9))).toBe(false);
		expect(await areStepsCounted(userId, new Date(2026, 9, 15, 9))).toBe(true);
		expect(await areStepsCounted(userId, new Date(2026, 9, 25, 9))).toBe(false);
	});
});
