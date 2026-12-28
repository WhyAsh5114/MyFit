import { parseMarkdownPage, renderMarkdown } from '#lib/markdown.js';
import { getLocale } from '#lib/paraglide/runtime.js';

const FILES = import.meta.glob<string>('./content/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

/** The privacy policy in the app's language. */
export function privacyPolicy() {
	const file = FILES[`./content/${getLocale()}.md`] ?? '';
	const { title, summary, body } = parseMarkdownPage(file);
	return { title, summary, html: renderMarkdown(body) };
}
