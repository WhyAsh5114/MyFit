<script lang="ts">
	import DatabaseIcon from '@lucide/svelte/icons/database';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { ToolPart } from './tool-part.js';

	const { part }: { part: ToolPart<'searchFoods'> } = $props();

	const query = $derived(part.input?.query ?? '');
</script>

<p role="status" class="flex max-w-full min-w-0 items-center gap-2 text-sm text-muted-foreground">
	{#if part.state === 'output-available'}
		<DatabaseIcon class="size-4 shrink-0" />
		<span class="min-w-0 truncate">
			{m['chat.searchedFoods']({ query, count: part.output.foods.length })}
		</span>
	{:else if part.state === 'output-error'}
		<TriangleAlertIcon class="size-4 shrink-0" />
		{m['chat.searchFoodsFailed']()}
	{:else}
		<Spinner />
		<span class="min-w-0 truncate">{m['chat.searchingFoods']({ query })}</span>
	{/if}
</p>
