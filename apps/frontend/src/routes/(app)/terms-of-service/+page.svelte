<script lang="ts">
	import MarkdownArticle from '#lib/components/markdown-article.svelte';

	let { data } = $props();
</script>

<MarkdownArticle html={data.html}>
	{#snippet header()}
		<h1>{data.title}</h1>
		<p>{data.summary}</p>
	{/snippet}
</MarkdownArticle>
