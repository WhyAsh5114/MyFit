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

const DEADLOCK = '40P01';
const MAX_ATTEMPTS = 3;

/**
 * Deletes everything a user stored, and the user, before Better Auth ends the sessions. The photos
 * go first: if the store is down, this throws while the account is still whole, and the user can
 * try again.
 */
export async function deleteUserData({ id, email }: { id: string; email: string }) {
	await deleteUserImages(id);

	for (let attempt = 1; ; attempt++) {
		try {
			return await deleteUserRows(id, email);
		} catch (error) {
			// A sync that is saving at the same moment can hold rows this needs, and need the user's.
			const deadlock = error instanceof Error && 'code' in error && error.code === DEADLOCK;
			if (!deadlock || attempt === MAX_ATTEMPTS) throw error;
		}
	}
}

/**
 * One transaction, so a failure keeps every row. The user's row is locked first and deleted here,
 * not left to Better Auth: a sync could otherwise save a row in between, and the user would stay
 * with most of the data gone.
 */
async function deleteUserRows(id: string, email: string) {
	const client = await pool.connect();
	try {
		await client.query('BEGIN');
		await client.query('SELECT 1 FROM "user" WHERE id = $1 FOR UPDATE', [id]);
		for (const table of USER_TABLES) {
			await client.query(`DELETE FROM "${table}" WHERE "userId" = $1`, [id]);
		}
		await client.query('DELETE FROM "Changelog" WHERE "scopeKey" = $1', [id]);
		// Unused sign-in codes are stored under the email address.
		await client.query('DELETE FROM verification WHERE identifier = $1', [
			`sign-in-otp-${email.toLowerCase()}`
		]);
		await client.query('DELETE FROM "user" WHERE id = $1', [id]);
		await client.query('COMMIT');
	} catch (error) {
		await client.query('ROLLBACK');
		throw error;
	} finally {
		client.release();
	}
}
