import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLACEHOLDERS } from '#routes/(app)/docs/placeholders.js';

const CONTENT = join(import.meta.dirname, '../../../src/routes/(app)/docs/content/en');
const read = (file: string) => readFileSync(join(CONTENT, file), 'utf8');
const placeholders = (text: string) =>
	[...text.matchAll(/\{\{(.*?)\}\}/g)].map(([, name]) => name ?? '');

const files = readdirSync(CONTENT);

describe.each(files)('%s', (file) => {
	it('starts with a title and a summary', () => {
		expect(read(file)).toMatch(/^---\ntitle: .+\nsummary: .+\n---\n/);
	});

	it('uses only placeholders that exist', () => {
		expect(Object.keys(PLACEHOLDERS)).toEqual(expect.arrayContaining(placeholders(read(file))));
	});
});
