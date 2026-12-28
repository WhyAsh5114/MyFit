import { parseMarkdownPage, renderMarkdown } from '#lib/markdown.js';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { PLACEHOLDERS, type Placeholder } from './placeholders.js';

/** The pages in reading order. `kind` is the page's Diátaxis type. */
const PAGES = {
	'first-day': { kind: 'tutorial', related: ['log-food', 'set-a-goal', 'about-your-goal'] },
	'log-food': { kind: 'howTo', related: ['recipes', 'calculations'] },
	'set-a-goal': { kind: 'howTo', related: ['pace', 'calculations', 'about-your-goal'] },
	recipes: { kind: 'howTo', related: ['log-food', 'terms'] },
	features: { kind: 'reference', related: ['log-food', 'terms', 'calculations'] },
	terms: { kind: 'reference', related: ['features', 'calculations'] },
	calculations: { kind: 'reference', related: ['set-a-goal', 'terms', 'about-your-goal'] },
	'about-your-goal': { kind: 'explanation', related: ['set-a-goal', 'pace', 'calculations'] },
	pace: { kind: 'explanation', related: ['set-a-goal', 'about-your-goal'] }
} as const;

export type DocSlug = keyof typeof PAGES;
type Kind = (typeof PAGES)[DocSlug]['kind'];

const KIND_LABELS: Record<Kind, () => string> = {
	tutorial: m['docs.kind.tutorial'],
	howTo: m['docs.kind.howTo'],
	reference: m['docs.kind.reference'],
	explanation: m['docs.kind.explanation']
};

const FILES = import.meta.glob<string>('./content/*/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

export const DOC_SLUGS = Object.keys(PAGES) as DocSlug[];
export const isDocSlug = (slug: string): slug is DocSlug => Object.hasOwn(PAGES, slug);

/** A page's title, summary and Markdown body, in the app's language. */
function read(slug: DocSlug) {
	const file = FILES[`./content/${getLocale()}/${slug}.md`] ?? '';
	return { slug, ...parseMarkdownPage(file) };
}

export const docSummary = (slug: DocSlug) => {
	const { title, summary } = read(slug);
	return { slug, title, summary };
};

/** Every page under its type, for the index. */
export const docGroups = () =>
	(Object.keys(KIND_LABELS) as Kind[]).map((kind) => ({
		kind: KIND_LABELS[kind](),
		pages: DOC_SLUGS.filter((slug) => PAGES[slug].kind === kind).map(docSummary)
	}));

export function docPage(slug: DocSlug) {
	const { title, summary, body } = read(slug);
	const markdown = body.replace(/\{\{(\w+)\}\}/g, (_, name: Placeholder) => PLACEHOLDERS[name]());
	return {
		title,
		summary,
		kind: KIND_LABELS[PAGES[slug].kind](),
		html: renderMarkdown(markdown),
		related: PAGES[slug].related.map(docSummary)
	};
}
