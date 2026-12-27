<!--
	@component
	One web search. Its sources are listed with those of the other searches (`sources.svelte`).
-->
<script lang="ts">
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { ToolPart } from './tool-part.js';

	const { part }: { part: ToolPart<'webSearch'> } = $props();

	const query = $derived(part.input?.query ?? '');
</script>

<p role="status" class="flex max-w-full min-w-0 items-center gap-2 text-sm text-muted-foreground">
	{#if part.state === 'output-available'}
		<GlobeIcon class="size-4 shrink-0" />
		<span class="min-w-0 truncate">
			{m['chat.searchedWeb']({ query, count: part.output.results.length })}
		</span>
	{:else if part.state === 'output-error'}
		<TriangleAlertIcon class="size-4 shrink-0" />
		{m['chat.searchWebFailed']()}
	{:else}
		<Spinner />
		<span class="min-w-0 truncate">{m['chat.searchingWeb']({ query })}</span>
	{/if}
</p>
