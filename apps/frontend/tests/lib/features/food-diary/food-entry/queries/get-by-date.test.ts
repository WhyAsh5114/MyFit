import { CalendarDate } from '@internationalized/date';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DbClient } from '#lib/clients/idb-client.js';
import { noDepends } from '#lib/data/dependencies.js';
import { getFoodEntriesByDate } from '#lib/features/food-diary/food-entry/queries/get-by-date.js';
import { foodEntry, freshDb } from '#tests/lib/support/local-db.js';

const userId = 'u1';
const date = new CalendarDate(2026, 3, 10);
const at = (hour: number) => new Date(2026, 2, 10, hour);
let db: DbClient;

const log = (id: string, productName: string, eatenAt: Date, energyKcal_100g: number) =>
	db.orm.foodEntry.create(foodEntry(userId, { id, productName, eatenAt, energyKcal_100g }));
const names = async () =>
	(await getFoodEntriesByDate(noDepends, { userId, date })).map((entry) => entry.productName);

beforeEach(async () => {
	db = await freshDb(userId);
});

describe('getFoodEntriesByDate', () => {
	it('puts the oldest entry first, however many calories it has', async () => {
		await log('a', 'Dinner', at(19), 500);
		await log('b', 'Breakfast', at(8), 50);

		expect(await names()).toEqual(['Breakfast', 'Dinner']);
	});

	// The entries of a recipe share one time, and their ids are random.
	it('orders entries of the same time as a recipe lists its foods, whatever their ids', async () => {
		await log('a', 'Milk', at(8), 60);
		await log('b', 'Oats', at(8), 370);
		await log('c', 'Almonds', at(8), 60);

		expect(await names()).toEqual(['Oats', 'Almonds', 'Milk']);
	});
});
