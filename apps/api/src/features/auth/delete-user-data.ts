import { pool } from '#lib/pool.js';
import { deleteUserImages } from '#src/features/chat/stored-images.js';

/**
 * The tables whose rows belong to a user without a cascade from the user's row, in an order that
 * respects their foreign keys. The rest go by cascade: recipe ingredients, chat messages,
 * sessions and sign-in accounts. A test fails when a table that references the user is missing.
 */
const USER_TABLES = [
	'FoodEntry',
	'ActivityEntry',
	'Meal',
	'Recipe',
	'Chat',
	'MacroTargets',
	'MacroMetrics',
	'ActivityPreferences'
];

/**
 * Deletes everything a user stored, before Better Auth deletes the user. The photos go first: if
 * the store is down, this throws while the account is still whole, and the user can try again.
 */
export async function deleteUserData({ id, email }: { id: string; email: string }) {
	await deleteUserImages(id);

	const client = await pool.connect();
	try {
		await client.query('BEGIN');
		for (const table of USER_TABLES) {
			await client.query(`DELETE FROM "${table}" WHERE "userId" = $1`, [id]);
		}
		await client.query('DELETE FROM "Changelog" WHERE "scopeKey" = $1', [id]);
		// Unused sign-in codes are stored under the email address.
		await client.query('DELETE FROM verification WHERE identifier = $1', [
			`sign-in-otp-${email.toLowerCase()}`
		]);
		await client.query('COMMIT');
	} catch (error) {
		await client.query('ROLLBACK');
		throw error;
	} finally {
		client.release();
	}
}
