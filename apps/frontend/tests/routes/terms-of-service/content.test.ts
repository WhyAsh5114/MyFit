import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { parseMarkdownPage } from '#lib/markdown.js';

const FILE = join(import.meta.dirname, '../../../src/routes/(app)/terms-of-service/content/en.md');

it('starts with a title and a summary', () => {
	const { title, summary, body } = parseMarkdownPage(readFileSync(FILE, 'utf8'));
	expect([title, summary, body]).not.toContain('');
});
