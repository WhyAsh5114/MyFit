import { marked } from 'marked';

/** Splits one of our Markdown pages into the title and summary it starts with, and its body. */
export function parseMarkdownPage(file: string) {
	const [, title = '', summary = '', body = ''] =
		/^---\ntitle: (.*)\nsummary: (.*)\n---\n([\s\S]*)$/.exec(file) ?? [];
	return { title, summary, body };
}

/**
 * HTML for Markdown from our own files, so there is nothing to sanitize. Links to other sites open
 * in a new tab.
 */
export const renderMarkdown = (markdown: string) =>
	marked
		.parse(markdown, { async: false })
		.replaceAll('<a href="http', '<a target="_blank" rel="noopener noreferrer" href="http');
