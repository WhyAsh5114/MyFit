<script lang="ts">
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { dayRangeLabel } from '#lib/features/assistant/tools/_common/day-range.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { ToolPart } from '../tool-part.js';

	const { part }: { part: ToolPart<'readFoodEntries'> } = $props();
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
