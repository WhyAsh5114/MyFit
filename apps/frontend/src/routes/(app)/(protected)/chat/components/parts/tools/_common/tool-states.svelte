<!--
	@component
	The states every tool that changes saved data goes through: finding what the call names on this
	device, the proposal to confirm, then the outcome.
-->
<script lang="ts" generics="K extends ConfirmedTool, Found">
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import XIcon from '@lucide/svelte/icons/x';
	import type { MyUITools } from '@myfit/api';
	import type { Snippet } from 'svelte';
	import type { ConfirmedTool, ConfirmedToolPart } from '../tool-part.js';

	type Input = MyUITools[K]['input'];
	type Output = MyUITools[K]['output'];

	type Props = {
		part: ConfirmedToolPart<K>;
		active: boolean;
		/** Reads what the call names from this device, once the model has named it. */
		find: (input: Input) => Promise<Found>;
		/** Whether the change was made. If not, the user cancelled it or nothing matched. */
		isDone: (output: Output) => boolean;
		text: { finding: string; cancelled: string; notFound: string; failed: string };
		/**
		 * The card that asks. `skipped` means the user typed something else instead of choosing, so it
		 * no longer asks. Shows nothing when nothing was found: the app answers the model by itself, and
		 * the output shows instead.
		 */
		proposal: Snippet<[found: Found, skipped: boolean, input: Input]>;
		result: Snippet<[output: Output, input: Input]>;
	};
	const { part, active, find, isDone, text, proposal, result }: Props = $props();

	const lookup = $derived.by(() => {
		if (part.state !== 'input-available') return null;
		return find(part.input);
	});
</script>

{#snippet finding()}
	<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
		<Spinner />
		{text.finding}
	</p>
{/snippet}

{#snippet failed()}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{text.failed}</Bubble.Content>
	</Bubble.Root>
{/snippet}

{#if part.state === 'input-streaming'}
	{@render finding()}
{:else if part.state === 'input-available' && lookup}
	{#await lookup}
		{@render finding()}
	{:then found}
		{@render proposal(found, !active, part.input)}
	{:catch}
		{@render failed()}
	{/await}
{:else if part.state === 'output-available'}
	{#if isDone(part.output)}
		{@render result(part.output, part.input)}
	{:else if part.output.cancelled}
		<p class="flex items-center gap-2 text-sm text-muted-foreground">
			<XIcon class="size-4 shrink-0" />
			{text.cancelled}
		</p>
	{:else}
		<p role="status" class="flex items-center gap-2 text-sm text-muted-foreground">
			<SearchXIcon class="size-4 shrink-0" />
			{text.notFound}
		</p>
	{/if}
{:else if part.state === 'output-error'}
	{@render failed()}
{/if}
