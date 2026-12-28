import { parseMarkdownPage, renderMarkdown } from '#lib/markdown.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { PageLoad } from './$types';

export const prerender = true;

const FILES = import.meta.glob<string>('./content/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

export const load: PageLoad = () => {
	const file = FILES[`./content/${getLocale()}.md`] ?? '';
	const { title, summary, body } = parseMarkdownPage(file);
	return { title, summary, html: renderMarkdown(body) };
};
