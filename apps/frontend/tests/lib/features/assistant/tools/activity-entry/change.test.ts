import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import {
	findActivitiesToDelete,
	summarizeActivity
} from '#lib/features/assistant/tools/activity-entry/delete.js';
import { planActivityUpdates } from '#lib/features/assistant/tools/activity-entry/update.js';
import { activityFormToActivityEntry } from '#lib/features/food-diary/activity-entry/model/mapper.js';
import { freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
let db: DbClient;

beforeEach(async () => {
	db = await freshDb(userId);
	const at = (hour: number) => new Date(2026, 10, 11, hour, 30, 45);
	const run = activityFormToActivityEntry({ name: 'Run', calories: 320 }, at(18), userId);
	await db.orm.activityEntry.create({ ...run, id: 'run' });
	await db.orm.activityEntry.create({ ...run, id: 'swim', name: 'Swim', performedAt: at(7) });
	await db.orm.activityEntry.create({
		...run,
		id: 'steps',
		name: 'Daily steps',
		quantityUnit: 'steps',
		systemGenerated: true
	});
});

describe('findActivitiesToDelete', () => {
	it('finds logged activities, oldest first, and never the daily one from Goals', async () => {
		const { entries, notFound } = await findActivitiesToDelete(userId, [
			'run',
			'swim',
			'steps',
			'gone'
		]);
		expect(entries.map((entry) => entry.id)).toEqual(['swim', 'run']);
		expect(notFound).toEqual(['steps', 'gone']);
		expect(summarizeActivity(entries[1])).toEqual({
			name: 'Run',
			calories: 320,
			date: '2026-11-11',
			time: '18:30'
		});
	});
});

describe('planActivityUpdates', () => {
	it('writes only the fields that change, and never the daily one from Goals', async () => {
		const { updates, notFound } = await planActivityUpdates(userId, [
			{ id: 'run', name: 'Run', calories: 350, performedAt: '2026-11-11T18:30' },
			{ id: 'steps', calories: 1 }
		]);
		expect(updates).toHaveLength(1);
		expect(updates[0].changes).toEqual({ calories: 350 });
		expect(updates[0].before.calories).toBe(320);
		expect(updates[0].after).toMatchObject({ name: 'Run', calories: 350 });
		expect(notFound).toEqual(['steps']);
	});

	it('moves an activity to another day', async () => {
		const { updates } = await planActivityUpdates(userId, [
			{ id: 'run', performedAt: '2026-11-10T19:00' }
		]);
		expect(updates[0].changes).toEqual({ performedAt: new Date(2026, 10, 10, 19) });
	});
});
