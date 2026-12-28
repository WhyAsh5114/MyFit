import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { authClient } from '#lib/clients/auth-client.js';
import { getDb, resetDb, type DbClient } from '#lib/clients/idb-client.js';
import { queryClient } from '#lib/clients/query-client.js';
import { accountSession } from '#lib/services/account/account-session.svelte.js';
import { clearSharedFiles } from '#lib/services/share-file.js';
import { syncWorkerState } from '#lib/services/sync/sync-worker.svelte.js';
import posthog from 'posthog-js';

/**
 * Refetches the session and waits until the store has the result. The store lags behind a sign-in
 * or sign-out, and the account only becomes ready once it has caught up, so callers that navigate
 * next wait here first.
 */
export async function settleSession() {
	const session = authClient.useSession();
	await session.get().refetch();

	// Better Auth's own post-sign-in or post-sign-out refetch can cancel the one we awaited, so
	// wait for the store to go idle rather than trusting that our request was the one that finished.
	const settled = Promise.withResolvers<void>();
	const unsubscribe = session.subscribe((current) => {
		if (!current.isPending && !current.isRefetching) settled.resolve();
	});
	try {
		await settled.promise;
	} finally {
		unsubscribe();
	}
	return session.get();
}

/** Confirms the session store has observed sign-out, so it cannot recreate the account being deleted. */
export async function signOutAndRefreshSession(): Promise<void> {
	// The result is ignored: a retry after a half-finished logout has no session left to end and
	// errors, so the session check below is what decides whether the sign-out worked.
	await authClient.signOut();

	// Sign-out only schedules a refetch; until it lands the store still holds the old session,
	// which would recreate the account we are about to delete.
	const current = await settleSession();
	if (current.error) throw new Error(current.error.message ?? 'Could not confirm sign-out');
	if (current.data) throw new Error('The session is still active. Please retry logging out.');
}

/**
 * Starts the sync if nothing is syncing: the session check hadn't answered when the user chose to
 * log out, or an earlier attempt stopped it. Another account's session must not push these edits.
 */
async function startSyncIfStopped(db: DbClient) {
	if (syncWorkerState.syncWorker) return;
	const [session, user] = await Promise.all([settleSession(), db.orm.user.first()]);
	if (session.data && session.data.user.id === user?.id) syncWorkerState.start(db);
}

/**
 * Saves queued edits, signs out, then deletes the local account, and keeps the logout choices
 * visible when any step fails. Unsynced edits are only deleted once sign-out has succeeded.
 */
export async function logout(discard = false) {
	if (accountSession.logout === 'saving' || accountSession.logout === 'discarding') return false;
	accountSession.logout = discard ? 'discarding' : 'saving';
	try {
		const db = await getDb();
		// Retry delays are skipped so a retry from the logout dialog attempts every queued edit.
		if (!discard && (await db.outbox.hasPending())) {
			await startSyncIfStopped(db);
			await syncWorkerState.syncWorker?.forceSync({ overrideBackoff: true });
		}
		await syncWorkerState.stop();
		await queryClient.cancelQueries();

		if (!discard && (await db.outbox.hasPending()))
			throw new Error('Some changes have not synced yet.');

		await signOutAndRefreshSession();
		await resetDb();
		await clearSharedFiles();
		queryClient.clear();
		await goto(resolve('login'));
		accountSession.logout = 'idle';
		posthog.capture('user_logged_out');
		posthog.reset();
		return true;
	} catch (error) {
		console.error('Could not log out', error);
		accountSession.logout = 'failed';
		return false;
	}
}

/** Returns to the account without deleting pending edits after a failed logout. */
export function cancelLogout() {
	accountSession.logout = 'idle';
}
