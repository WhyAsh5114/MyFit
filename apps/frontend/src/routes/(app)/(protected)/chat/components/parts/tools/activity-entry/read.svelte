<script lang="ts">
	import { ActivityIcon, TriangleAlertIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { dayRangeLabel } from '#lib/features/assistant/tools/_common/day-range.js';
	import { m } from '#lib/paraglide/messages.js';

	type ReadActivityEntriesPart = Extract<
		MyUIMessage['parts'][number],
		{ type: 'tool-readActivityEntries' }
	>;
	const { part }: { part: ReadActivityEntriesPart } = $props();
</script>

<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
	{#if part.state === 'output-available'}
		<ActivityIcon class="size-4" />
		{m['chat.readActivity']({ range: dayRangeLabel(part.input) })}
	{:else if part.state === 'output-error'}
		<TriangleAlertIcon class="size-4" />
		{m['chat.readActivityFailed']()}
	{:else}
		<Spinner />
		{m['chat.readingActivity']()}
	{/if}
</p>
