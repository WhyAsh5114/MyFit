<script lang="ts">
	import { BookOpenIcon, TriangleAlertIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { dayRangeLabel } from '#lib/features/assistant/tools/_common/day-range.js';
	import { m } from '#lib/paraglide/messages.js';

	type ReadFoodEntriesPart = Extract<
		MyUIMessage['parts'][number],
		{ type: 'tool-readFoodEntries' }
	>;
	const { part }: { part: ReadFoodEntriesPart } = $props();
</script>

<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
	{#if part.state === 'output-available'}
		<BookOpenIcon class="size-4" />
		{m['chat.readDiary']({ range: dayRangeLabel(part.input) })}
	{:else if part.state === 'output-error'}
		<TriangleAlertIcon class="size-4" />
		{m['chat.readDiaryFailed']()}
	{:else}
		<Spinner />
		{m['chat.readingDiary']()}
	{/if}
</p>
