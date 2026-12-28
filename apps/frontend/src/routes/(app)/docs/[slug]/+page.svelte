<script lang="ts">
	import MarkdownArticle from '#lib/components/markdown-article.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import DocLinks from '../components/doc-links.svelte';

	let { data } = $props();
</script>

<MarkdownArticle html={data.html}>
	{#snippet header()}
		<p class="not-prose label-mono">{data.kind}</p>
		<h1>{data.title}</h1>
		<p>{data.summary}</p>
	{/snippet}
</MarkdownArticle>

<nav class="mt-6 flex flex-col gap-2" aria-labelledby="docs-related">
	<h2 id="docs-related" class="text-sm font-medium text-muted-foreground">
		{m['docs.related']()}
	</h2>
	<DocLinks pages={data.related} />
</nav>
