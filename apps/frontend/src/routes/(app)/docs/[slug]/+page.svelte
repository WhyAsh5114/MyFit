<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import DocLinks from '../components/doc-links.svelte';

	let { data } = $props();
</script>

<article
	class="prose prose-sm max-w-none dark:prose-invert prose-code:text-xs prose-pre:rounded-lg prose-pre:border prose-pre:bg-muted/50 prose-pre:p-3 prose-pre:text-xs prose-pre:whitespace-pre-wrap prose-pre:text-foreground prose-table:text-sm"
>
	<header>
		<p class="not-prose label-mono">{data.kind}</p>
		<h1>{data.title}</h1>
		<p>{data.summary}</p>
	</header>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own Markdown files -->
	{@html data.html}
</article>

<nav class="mt-6 flex flex-col gap-2" aria-labelledby="docs-related">
	<h2 id="docs-related" class="text-sm font-medium text-muted-foreground">
		{m['docs.related']()}
	</h2>
	<DocLinks pages={data.related} />
</nav>

<style>
	/* Typography's default text is a muted gray; docs read in the normal text colour. */
	article {
		--tw-prose-body: var(--foreground);
		--tw-prose-headings: var(--foreground);
		--tw-prose-bold: var(--foreground);
		--tw-prose-links: var(--foreground);
		--tw-prose-bullets: var(--muted-foreground);
		--tw-prose-counters: var(--muted-foreground);
		--tw-prose-invert-body: var(--foreground);
		--tw-prose-invert-bullets: var(--muted-foreground);
		--tw-prose-invert-counters: var(--muted-foreground);
	}

	/* A list of links to other sites, such as papers, is a card with one tappable row per link. */
	article :global(ul:has(> li > a[target='_blank']:first-child)) {
		padding: 0;
		list-style: none;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--card);
	}
	article :global(li:has(> a[target='_blank']:first-child)) {
		position: relative;
		margin: 0;
		padding: 0.75rem 2.5rem 0.75rem 1rem;
		color: var(--muted-foreground);
	}
	article :global(li:has(> a[target='_blank']:first-child):not(:last-child)) {
		border-bottom: 1px solid var(--border);
	}
	article :global(li > a[target='_blank']:first-child) {
		text-decoration: none;
	}
	article :global(li > a[target='_blank']:first-child)::before {
		content: '';
		position: absolute;
		inset: 0;
	}
	article :global(li > a[target='_blank']:first-child)::after {
		content: '↗';
		position: absolute;
		top: 50%;
		right: 1rem;
		translate: 0 -50%;
		color: var(--muted-foreground);
	}
</style>
