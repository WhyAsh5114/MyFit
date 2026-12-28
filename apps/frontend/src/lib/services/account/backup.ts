import { Capacitor } from '@capacitor/core';
import { getLocalTimeZone, today } from '@internationalized/date';
import { getDb } from '#lib/clients/idb-client.js';
import { downloadBlob, shareNatively } from '#lib/services/share-file.js';
import { syncWorkerState } from '#lib/services/sync/sync-worker.svelte.js';

/** Raise it when the shape below changes, so a reader of the file knows what to expect. */
const BACKUP_VERSION = 1;

/** Everything the device stores for the account, one list per table. */
export async function readBackup() {
	const { orm } = await getDb();
	const [
		user,
		macroMetrics,
		macroTargets,
		activityPreferences,
		meal,
		foodEntry,
		activityEntry,
		recipe,
		recipeIngredient,
		chat,
		chatMessage
	] = await Promise.all([
		orm.user.all(),
		orm.macroMetrics.all(),
		orm.macroTargets.all(),
		orm.activityPreferences.all(),
		orm.meal.all(),
		orm.foodEntry.all(),
		orm.activityEntry.all(),
		orm.recipe.all(),
		orm.recipeIngredient.all(),
		orm.chat.all(),
		orm.chatMessage.all()
	]);
	return {
		app: 'MyFit',
		version: BACKUP_VERSION,
		createdAt: new Date(),
		data: {
			user,
			macroMetrics,
			macroTargets,
			activityPreferences,
			meal,
			foodEntry,
			activityEntry,
			recipe,
			recipeIngredient,
			chat,
			chatMessage
		}
	};
}

/**
 * Gives the user a file with all their data: a download on the web, the share sheet on a phone.
 * It syncs first, because a device that just signed in may not have everything yet. Offline, the
 * file holds what the device has.
 */
export async function saveBackup() {
	await syncWorkerState.syncWorker?.forceSync().catch(() => {});
	const json = JSON.stringify(await readBackup(), null, '\t');
	const blob = new Blob([json], { type: 'application/json' });
	const filename = `myfit-backup-${today(getLocalTimeZone()).toString()}.json`;
	if (Capacitor.isNativePlatform()) await shareNatively(blob, filename);
	else downloadBlob(blob, filename);
}
