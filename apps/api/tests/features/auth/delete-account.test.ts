import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';

const storage = vi.hoisted(() => ({ keys: new Set<string>(), down: false }));
vi.mock('#lib/storage.js', () => ({
	getStorage: async () => ({
		// Two keys a page, so a user with more photos needs several.
		list: async ({ prefix }: { prefix: string }) => {
			if (storage.down) throw new Error('The store is down');
			const keys = [...storage.keys].filter((key) => key.startsWith(prefix));
			return { contents: keys.slice(0, 2).map((key) => ({ key })) };
		},
		delete: async (key: string) => void storage.keys.delete(key)
	})
}));
vi.mock('#src/mailer.js', () => ({ sendOTPEmail: async () => {} }));

const { authRoutes } = await import('#src/features/auth/routes.js');
const { pool } = await import('#lib/pool.js');

const BASE = 'http://localhost:3000/api/auth';
/** Every table with a foreign key to the user. `seed` writes a row to each one sign-in doesn't. */
const TABLES_OF_A_USER = [
	'ActivityEntry',
	'ActivityPreferences',
	'Chat',
	'FoodEntry',
	'MacroMetrics',
	'MacroTargets',
	'Meal',
	'Recipe',
	'account',
	'session'
];

type TestUser = { id: string; email: string; cookie: string };
let user: TestUser;
let other: TestUser;

const post = (path: string, body: object, cookie = '') =>
	authRoutes.request(`${BASE}${path}`, {
		method: 'POST',
		headers: { 'content-type': 'application/json', origin: 'http://localhost:3000', cookie },
		body: JSON.stringify(body)
	});

/** Signs in as a new user, through the real sign-in code. */
async function signUp(): Promise<TestUser> {
	const email = `delete-${randomUUID()}@example.com`;
	await post('/email-otp/send-verification-otp', { email, type: 'sign-in' });
	const { rows } = await pool.query('SELECT value FROM verification WHERE identifier = $1', [
		`sign-in-otp-${email}`
	]);
	const response = await post('/sign-in/email-otp', { email, otp: rows[0].value.split(':')[0] });
	const { user } = (await response.json()) as { user: { id: string } };
	return { id: user.id, email, cookie: response.headers.getSetCookie()[0].split(';')[0] };
}

/** One of everything a user can store. */
async function seed({ id, email }: TestUser) {
	const [meal, recipe, chat] = [randomUUID(), randomUUID(), randomUUID()];
	const insert = (sql: string, values: unknown[]) => pool.query(`INSERT INTO ${sql}`, values);
	await insert(`"Meal" (id, name, "sortOrder", active, "userId") VALUES ($1, 'm', 0, true, $2)`, [
		meal,
		id
	]);
	await insert(`"Recipe" (id, name, "userId") VALUES ($1, 'r', $2)`, [recipe, id]);
	await insert(
		`"RecipeIngredient" (id, "recipeId", "productName", "quantityG", "preferredUnit",
			"energyKcal_100g", "proteinsG_100g", "fatG_100g", "carbohydratesG_100g")
		VALUES ($1, $2, 'f', 1, 'g', 1, 1, 1, 1)`,
		[randomUUID(), recipe]
	);
	await insert(
		`"FoodEntry" (id, "eatenAt", "productName", "quantityG", "preferredUnit", "mealId", "recipeId",
			"userId", "energyKcal_100g", "proteinsG_100g", "fatG_100g", "carbohydratesG_100g")
		VALUES ($1, now(), 'f', 1, 'g', $2, $3, $4, 1, 1, 1, 1)`,
		[randomUUID(), meal, recipe, id]
	);
	await insert(
		`"ActivityEntry" (id, name, "performedAt", calories, quantity, "quantityUnit", "systemGenerated", "userId")
		VALUES ($1, 'a', now(), 1, 1, 'steps', false, $2)`,
		[randomUUID(), id]
	);
	await insert(`"Chat" (id, title, "updatedAt", "userId") VALUES ($1, 'c', now(), $2)`, [chat, id]);
	await insert(
		`"ChatMessage" (id, position, role, parts, "chatId") VALUES ($1, 0, 'user', '[]', $2)`,
		[randomUUID(), chat]
	);
	await insert(
		`"MacroTargets" (id, "effectiveFrom", quantifier, "weeklyCaloricChange", "userId")
		VALUES ($1, now(), 'Absolute', 0, $2)`,
		[randomUUID(), id]
	);
	await insert(
		`"MacroMetrics" (id, "effectiveFrom", bodyweight, "bodyweightUnit", height, "heightUnit", age, gender, "userId")
		VALUES ($1, now(), 80, 'kg', 180, 'cm', 30, 'Male', $2)`,
		[randomUUID(), id]
	);
	await insert(
		`"ActivityPreferences" (id, "effectiveFrom", "adjustmentType", "userId")
		VALUES ($1, now(), 'Manual', $2)`,
		[randomUUID(), id]
	);
	await insert(
		`"Changelog" (id, model, "keyPath", operation, "scopeKey", "outboxEventId")
		VALUES ($1, 'Meal', $2, 'create', $3, $4)`,
		[randomUUID(), JSON.stringify([meal]), id, randomUUID()]
	);
	// Email sign-in stores no account row; a social login would.
	await insert(
		`account (id, "accountId", "providerId", "userId", "updatedAt") VALUES ($1, $1, 'p', $2, now())`,
		[randomUUID(), id]
	);
	// A code that was asked for and never used.
	await post('/email-otp/send-verification-otp', { email, type: 'sign-in' });
	storage.keys.add(`chat-images/${id}/1`).add(`chat-images/${id}/2`).add(`chat-images/${id}/3`);
}

/** How many rows each table holds for a user, leaving out the empty ones. */
async function rowsOf({ id, email }: TestUser) {
	const { rows } = await pool.query(
		`SELECT name, count FROM (
			SELECT 'user' AS name, (SELECT count(*) FROM "user" WHERE id = $1)::int AS count
			UNION ALL SELECT 'ActivityEntry', (SELECT count(*) FROM "ActivityEntry" WHERE "userId" = $1)
			UNION ALL SELECT 'ActivityPreferences', (SELECT count(*) FROM "ActivityPreferences" WHERE "userId" = $1)
			UNION ALL SELECT 'Changelog', (SELECT count(*) FROM "Changelog" WHERE "scopeKey" = $1)
			UNION ALL SELECT 'Chat', (SELECT count(*) FROM "Chat" WHERE "userId" = $1)
			UNION ALL SELECT 'FoodEntry', (SELECT count(*) FROM "FoodEntry" WHERE "userId" = $1)
			UNION ALL SELECT 'MacroMetrics', (SELECT count(*) FROM "MacroMetrics" WHERE "userId" = $1)
			UNION ALL SELECT 'MacroTargets', (SELECT count(*) FROM "MacroTargets" WHERE "userId" = $1)
			UNION ALL SELECT 'Meal', (SELECT count(*) FROM "Meal" WHERE "userId" = $1)
			UNION ALL SELECT 'Recipe', (SELECT count(*) FROM "Recipe" WHERE "userId" = $1)
			UNION ALL SELECT 'account', (SELECT count(*) FROM account WHERE "userId" = $1)
			UNION ALL SELECT 'session', (SELECT count(*) FROM session WHERE "userId" = $1)
			UNION ALL SELECT 'verification', (SELECT count(*) FROM verification WHERE identifier LIKE '%' || $2)
		) AS counts WHERE count > 0`,
		[id, email]
	);
	return rows.map(({ name }) => name);
}

const EVERYTHING = ['user', 'Changelog', 'verification', ...TABLES_OF_A_USER].toSorted();

beforeAll(async () => {
	other = await signUp();
	await seed(other);
});

beforeEach(async () => {
	storage.down = false;
	user = await signUp();
	await seed(user);
});

afterEach(async () => {
	storage.down = false;
	await post('/delete-user', {}, user.cookie);
});

afterAll(async () => {
	await post('/delete-user', {}, other.cookie);
	await pool.end();
});

test("deletes all of the user's rows and photos, and nobody else's", async () => {
	expect((await rowsOf(user)).toSorted()).toEqual(EVERYTHING);

	const response = await post('/delete-user', {}, user.cookie);

	expect(response.status).toBe(200);
	expect(await rowsOf(user)).toEqual([]);
	expect((await rowsOf(other)).toSorted()).toEqual(EVERYTHING);
	expect([...storage.keys]).toEqual([
		`chat-images/${other.id}/1`,
		`chat-images/${other.id}/2`,
		`chat-images/${other.id}/3`
	]);
});

test('works in a session that started long ago', async () => {
	await pool.query(
		`UPDATE session SET "createdAt" = now() - interval '6 months' WHERE "userId" = $1`,
		[user.id]
	);

	expect((await post('/delete-user', {}, user.cookie)).status).toBe(200);
	expect(await rowsOf(user)).toEqual([]);
});

test('keeps the whole account when the photos cannot be deleted', async () => {
	storage.down = true;

	expect((await post('/delete-user', {}, user.cookie)).status).toBe(500);
	expect((await rowsOf(user)).toSorted()).toEqual(EVERYTHING);
});

/** Waits until another connection waits for a lock that `pid` holds. */
const waitUntilBlockedBy = (pid: number) =>
	vi.waitFor(async () => {
		const { rows } = await pool.query(
			'SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))',
			[pid]
		);
		expect(rows).not.toEqual([]);
	});

const addMeal = `INSERT INTO "Meal" (id, name, "sortOrder", active, "userId") VALUES ($1, 'late', 1, true, $2)`;

test('deletes what a sync is still saving', async () => {
	const sync = await pool.connect();
	try {
		await sync.query('BEGIN');
		const { rows } = await sync.query('SELECT pg_backend_pid() AS pid');
		await sync.query(addMeal, [randomUUID(), user.id]);
		const deleting = post('/delete-user', {}, user.cookie);
		await waitUntilBlockedBy(rows[0].pid);
		await sync.query('COMMIT');

		expect((await deleting).status).toBe(200);
		expect(await rowsOf(user)).toEqual([]);
	} finally {
		sync.release(true);
	}
});

test('finishes when a sync and the delete wait for each other', async () => {
	const sync = await pool.connect();
	try {
		await sync.query('BEGIN');
		const { rows } = await sync.query('SELECT pg_backend_pid() AS pid');
		await sync.query(`UPDATE "Meal" SET name = 'renamed' WHERE "userId" = $1`, [user.id]);
		const deleting = post('/delete-user', {}, user.cookie);
		await waitUntilBlockedBy(rows[0].pid);
		// Postgres ends the deadlock by failing one of the two. Either may lose.
		await sync.query(addMeal, [randomUUID(), user.id]).catch(() => {});
		await sync.query('COMMIT');

		expect((await deleting).status).toBe(200);
		expect(await rowsOf(user)).toEqual([]);
	} finally {
		sync.release(true);
	}
});

test('refuses a request without a session', async () => {
	expect((await post('/delete-user', {})).status).toBe(401);
	expect((await rowsOf(user)).toSorted()).toEqual(EVERYTHING);
});

// A new table must be added to `USER_TABLES` in delete-user-data.ts, or cascade from the user, and
// be seeded above. Otherwise deleting an account fails or leaves rows behind.
test('knows every table that references the user', async () => {
	const { rows } = await pool.query(
		`SELECT DISTINCT c.relname AS name FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid
		WHERE k.contype = 'f' AND k.confrelid = 'public."user"'::regclass`
	);

	expect(rows.map(({ name }) => name).toSorted()).toEqual(TABLES_OF_A_USER);
});
