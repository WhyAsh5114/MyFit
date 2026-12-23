<script lang="ts">
	import { BookOpenIcon, TriangleAlertIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type ReadRecipesPart = Extract<MyUIMessage['parts'][number], { type: 'tool-readRecipes' }>;
	const { part }: { part: ReadRecipesPart } = $props();
</script>

<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
	{#if part.state === 'output-available'}
		<BookOpenIcon class="size-4 shrink-0" />
		{#if part.output.recipes.length === 0}
			{m['chat.readRecipesEmpty']()}
		{:else}
			{m['chat.readRecipes']({ count: part.output.recipes.length })}
		{/if}
	{:else if part.state === 'output-error'}
		<TriangleAlertIcon class="size-4 shrink-0" />
		{m['chat.readRecipesFailed']()}
	{:else}
		<Spinner />
		{m['chat.readingRecipes']()}
	{/if}
</p>
