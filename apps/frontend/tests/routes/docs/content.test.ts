import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLACEHOLDERS } from '#routes/(app)/docs/placeholders.js';

const CONTENT = join(import.meta.dirname, '../../../src/routes/(app)/docs/content');
const read = (locale: string, file: string) => readFileSync(join(CONTENT, locale, file), 'utf8');
const placeholders = (text: string) =>
	[...text.matchAll(/\{\{(.*?)\}\}/g)].map(([, name]) => name ?? '').sort();
/** The kind of each block, so a paragraph or step missing from a translation shows. */
const outline = (text: string) => text.match(/^(#+|-|\d+\.|\||```|(?=\S))/gm);

const files = readdirSync(join(CONTENT, 'en'));

it('has the same pages in every language', () => {
	expect(readdirSync(join(CONTENT, 'hi'))).toEqual(files);
});

describe.each(files)('%s', (file) => {
	it('starts with a title and a summary', () => {
		for (const locale of ['en', 'hi']) {
			expect(read(locale, file)).toMatch(/^---\ntitle: .+\nsummary: .+\n---\n/);
		}
	});

	it('uses only placeholders that exist, and the same ones in Hindi', () => {
		const used = placeholders(read('en', file));
		expect(Object.keys(PLACEHOLDERS)).toEqual(expect.arrayContaining(used));
		expect(placeholders(read('hi', file))).toEqual(used);
	});

	it('has the same structure in Hindi', () => {
		expect(outline(read('hi', file))).toEqual(outline(read('en', file)));
	});
});
