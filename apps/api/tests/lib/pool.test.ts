import pg from 'pg';
import { afterAll, expect, test } from 'vitest';
import { pool } from '#lib/pool.js';

afterAll(() => pool.end());

// Without an `error` listener on the pool, Node ends the process here, and Vitest reports it.
test('keeps running when Postgres drops an idle connection', async () => {
	const { rows } = await pool.query<{ pid: number }>('select pg_backend_pid() as pid');

	const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await admin.connect();
	await admin.query('select pg_terminate_backend($1)', [rows[0]?.pid]);
	await admin.end();

	await expect.poll(() => pool.totalCount).toBe(0);
	const { rows: next } = await pool.query<{ ok: number }>('select 1 as ok');
	expect(next).toEqual([{ ok: 1 }]);
});
