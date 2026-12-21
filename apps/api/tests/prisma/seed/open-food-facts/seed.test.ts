import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { Client } from 'pg';
import { test } from 'vitest';
import {
	CREATE_STAGING_TABLE_SQL,
	INSERT_INTO_NUTRITION_DATA_SQL
} from '#prisma/seed/open-food-facts/utils/staging-schema.js';

const execute = promisify(execFile);
const databaseUrl = process.env.TEST_DATABASE_URL;
if (!databaseUrl) throw new Error('Set TEST_DATABASE_URL to a migrated test Postgres database.');

const BASE_COLUMNS =
	'code\tproduct_name\tenergy-kcal_100g\tproteins_100g\tfat_100g\tcarbohydrates_100g\tunique_scans_n\tcompleteness\tsugars_100g';

/** Build a small OFF export, exercising the production mapper, filter and COPY stream. */
function fixture(rows: string[], columns = BASE_COLUMNS): Buffer {
	return gzipSync([columns, ...rows, ''].join('\n'));
}

/** Run the same importer as seed:off against a cached export and an isolated table. */
function runSeed(databaseUrl: string, directory: string, env: NodeJS.ProcessEnv = {}) {
	return execute(
		process.execPath,
		[fileURLToPath(new URL('../../../../prisma/seed/open-food-facts/main.ts', import.meta.url))],
		{
			env: {
				...process.env,
				DATABASE_URL: databaseUrl,
				OFF_DATA_DIR: directory,
				ROW_LIMIT: '',
				REFRESH_OFF_DATA: '',
				SEED_IF_EMPTY: '',
				...env
			}
		}
	);
}

test('seed deduplicates, refreshes without changing ids, and keeps zero-energy foods', async () => {
	const directory = await mkdtemp(path.join(tmpdir(), 'nutrition-seed-'));
	const schema = `nutrition_seed_test_${randomUUID().replaceAll('-', '')}`;
	const url = new URL(databaseUrl!);
	url.searchParams.set('options', `-csearch_path=${schema},public`);
	const client = new Client({ connectionString: url.toString() });
	const seed = (env: NodeJS.ProcessEnv = {}) => runSeed(url.toString(), directory, env);
	await client.connect();
	try {
		await client.query(`CREATE SCHEMA "${schema}"`);
		await client.query('CREATE TABLE "NutritionData" (LIKE public."NutritionData" INCLUDING ALL)');
		await writeFile(
			path.join(directory, 'products.csv.gz'),
			fixture([
				'water\tWater\t0\t0\t0\t0\t0\t1\t0',
				'milk\tMilk duplicate\t40\t3\t1\t4\t10\t1\t4',
				'milk\tMilk\t45\t3\t2\t4\t200\t1\t4',
				'missing\tMissing protein\t40\t\t1\t4\t0\t1\t0',
				'negative\tInvalid fat\t40\t3\t-1\t4\t0\t1\t0'
			])
		);
		await seed({ SEED_IF_EMPTY: '1' });
		const first = (await client.query('SELECT * FROM "NutritionData" ORDER BY code')).rows;
		assert.deepEqual(
			first.map((row) => [row.code, row.productName, row.energyKcal_100g]),
			[
				['milk', 'Milk', 45],
				['water', 'Water', 0]
			]
		);
		await seed();
		assert.deepEqual(
			(await client.query('SELECT * FROM "NutritionData" ORDER BY code')).rows,
			first
		);

		await writeFile(
			path.join(directory, 'products.csv.gz'),
			fixture(['milk\tMilk refreshed\t48\t4\t2\t5\t300\t0.8\t5'])
		);
		await seed();
		const refreshed = (await client.query('SELECT * FROM "NutritionData" ORDER BY code')).rows;
		assert.equal(refreshed.length, 2);
		assert.equal(refreshed[0].id, first[0].id);
		assert.equal(refreshed[0].productName, 'Milk refreshed');
		assert.equal(refreshed[0].sugarsG_100g, 5);
		assert.deepEqual(refreshed[1], first[1]);
		// Deploy restarts do not read the cache or modify an already populated table.
		await rm(path.join(directory, 'products.csv.gz'));
		await seed({ SEED_IF_EMPTY: '1' });

		await writeFile(
			path.join(directory, 'products.csv.gz'),
			fixture(['bad\tOverflow\t40\t3\t1\t4\t100000000000000000000\t1\t0'])
		);
		await assert.rejects(seed());
		assert.deepEqual(
			(await client.query('SELECT * FROM "NutritionData" ORDER BY code')).rows,
			refreshed
		);

		await client.query('TRUNCATE "NutritionData"');
		await writeFile(
			path.join(directory, 'products.csv.gz'),
			fixture(['one\tOne\t0\t0\t0\t0\t0\t1\t0', 'two\tTwo\t0\t0\t0\t0\t0\t1\t0'])
		);
		await seed({ ROW_LIMIT: '1' });
		assert.deepEqual((await client.query('SELECT code FROM "NutritionData"')).rows, [
			{ code: 'one' }
		]);
	} finally {
		await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
		await client.end();
		await rm(directory, { recursive: true, force: true });
	}
});

test('seed converts gram-based OFF micronutrients to the units each column names', async () => {
	const directory = await mkdtemp(path.join(tmpdir(), 'nutrition-seed-'));
	const schema = `nutrition_seed_test_${randomUUID().replaceAll('-', '')}`;
	const url = new URL(databaseUrl!);
	url.searchParams.set('options', `-csearch_path=${schema},public`);
	const client = new Client({ connectionString: url.toString() });
	await client.connect();
	try {
		await client.query(`CREATE SCHEMA "${schema}"`);
		await client.query('CREATE TABLE "NutritionData" (LIKE public."NutritionData" INCLUDING ALL)');
		// Whole milk as OFF exports it: every mass nutrient per 100 g is in grams.
		await writeFile(
			path.join(directory, 'products.csv.gz'),
			fixture(
				[
					'milk\tMilk\t61\t3.2\t3.3\t4.8\t10\t1\t4.8\t0.11\t0.27\t0.11\t0.0000001\t0.000003\t0.0000013\t0.0000005\t0.14\t0.013'
				],
				`${BASE_COLUMNS}\tsodium_100g\tsalt_100g\tcalcium_100g\tvitamin-d_100g\tvitamin-a_100g\tvitamin-b12_100g\tvitamin-b9_100g\tpotassium_100g\tcholesterol_100g`
			)
		);
		await runSeed(url.toString(), directory);
		assert.deepEqual(
			(
				await client.query(
					'SELECT "sodiumMg_100g", "saltG_100g", "calciumMg_100g", "vitaminDIU_100g", "vitaminAIU_100g", "vitaminB12Mcg_100g", "vitaminB9Mcg_100g", "potassiumMg_100g", "cholesterolMg_100g" FROM "NutritionData"'
				)
			).rows,
			[
				{
					sodiumMg_100g: 110,
					saltG_100g: 0.27,
					calciumMg_100g: 110,
					vitaminDIU_100g: 4,
					vitaminAIU_100g: 9.99,
					vitaminB12Mcg_100g: 1.3,
					vitaminB9Mcg_100g: 0.5,
					potassiumMg_100g: 140,
					cholesterolMg_100g: 13
				}
			]
		);
	} finally {
		await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
		await client.end();
		await rm(directory, { recursive: true, force: true });
	}
});

test('upsert skips null quality metrics before selecting duplicate food codes', async () => {
	const schema = `nutrition_seed_test_${randomUUID().replaceAll('-', '')}`;
	const client = new Client({ connectionString: databaseUrl });
	await client.connect();
	try {
		await client.query('BEGIN');
		await client.query(`CREATE SCHEMA "${schema}"`);
		await client.query(`SET LOCAL search_path TO "${schema}", public`);
		await client.query('CREATE TABLE "NutritionData" (LIKE public."NutritionData" INCLUDING ALL)');
		await client.query(CREATE_STAGING_TABLE_SQL);
		await client.query(`
			INSERT INTO nutrition_data_staging (
				code, product_name, completeness, unique_scans,
				energy_kcal_100g, proteins_g_100g, fat_g_100g, carbohydrates_g_100g
			) VALUES
				('milk', 'Milk', 1, 10, 45, 3, 2, 4),
				('milk', 'Invalid duplicate', NULL, 500, 40, 3, 1, 4),
				('missing-completeness', 'Missing completeness', NULL, 0, 40, 3, 1, 4),
				('missing-scans', 'Missing scans', 1, NULL, 40, 3, 1, 4),
				('water', 'Water', 0, 0, 0, 0, 0, 0)
		`);
		await client.query(INSERT_INTO_NUTRITION_DATA_SQL);
		assert.deepEqual(
			(await client.query('SELECT code, "productName" FROM "NutritionData" ORDER BY code')).rows,
			[
				{ code: 'milk', productName: 'Milk' },
				{ code: 'water', productName: 'Water' }
			]
		);
	} finally {
		await client.query('ROLLBACK');
		await client.end();
	}
});
