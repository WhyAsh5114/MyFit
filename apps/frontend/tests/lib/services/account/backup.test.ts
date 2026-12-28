import { beforeEach, expect, it } from 'vitest';
import contract from '@myfit/shared/generated/contract.json';
import { readBackup } from '#lib/services/account/backup.js';
import { foodEntry, freshDb } from '#tests/lib/support/local-db.js';
import type { DbClient } from '#lib/clients/idb-client.js';

let db: DbClient;

beforeEach(async () => {
	db = await freshDb('u1');
});

it('holds every table on the device, so a new one is not left out', async () => {
	const { data } = await readBackup();

	expect(Object.keys(data).toSorted()).toEqual(Object.keys(contract.roots).toSorted());
});

it('includes edits that have not synced yet', async () => {
	await db.orm.foodEntry.create(foodEntry('u1', { id: 'f1', eatenAt: new Date(0) }));

	const { data } = await readBackup();

	expect(data.user).toMatchObject([{ id: 'u1', email: 'e@example.test' }]);
	expect(data.foodEntry).toMatchObject([{ id: 'f1', quantityG: 100 }]);
});
