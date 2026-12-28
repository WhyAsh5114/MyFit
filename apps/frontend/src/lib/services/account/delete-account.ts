import { authClient } from '#lib/clients/auth-client.js';
import posthog from 'posthog-js';
import { logout, settleSession } from './logout.js';

/**
 * Deletes the account on the server and then on this device, and returns to login. Answers
 * `signedOut` when this device isn't signed in as `userId`, because the server deletes the account
 * of the session. Throws when the server didn't delete it; nothing on the device changed then.
 */
export async function deleteAccount(userId: string): Promise<'deleted' | 'signedOut'> {
	const session = await settleSession();
	if (session.error) throw new Error(session.error.message ?? 'Could not check the session');
	if (session.data?.user.id !== userId) return 'signedOut';

	const { error } = await authClient.deleteUser();
	if (error) throw new Error(error.message ?? 'Could not delete the account');

	posthog.capture('account_deleted');
	// Nothing is left to sync to. If clearing the device fails, the logout dialog offers a retry.
	await logout(true);
	return 'deleted';
}
