<!--
	@component
	The states of a tool that creates something: the model writing it, then one card that asks and,
	once answered, says how it went. A change to saved data goes through `tool-states.svelte` instead.
-->
<script lang="ts" generics="K extends CreateTool">
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import type { MyUITools } from '@myfit/api';
	import type { Snippet } from 'svelte';
	import type { CreateTool, InferredToolPart, ProposalStatus } from '../tool-part.js';

	type Input = MyUITools[K]['input'];
	type Output = MyUITools[K]['output'];

	type Props = {
		part: InferredToolPart<K>;
		active: boolean;
		/** Whether it was created. If not, the user cancelled it. */
		isDone: (output: Output) => boolean;
		text: { preparing: string; failed: string };
		card: Snippet<[input: Input, status: ProposalStatus]>;
	};
	const { part, active, isDone, text, card }: Props = $props();

	const status = $derived.by((): ProposalStatus => {
		if (part.state === 'output-available') return isDone(part.output) ? 'done' : 'cancelled';
		return active ? 'asking' : 'skipped';
	});
</script>

{#if part.state === 'input-streaming'}
	<Bubble.Root variant="ghost">
		<Bubble.Content class="flex items-center gap-2 text-muted-foreground">
			<Spinner />
			{text.preparing}
		</Bubble.Content>
	</Bubble.Root>
{:else if part.state === 'input-available' || part.state === 'output-available'}
	{@render card(part.input, status)}
{:else if part.state === 'output-error'}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{text.failed}</Bubble.Content>
	</Bubble.Root>
{/if}
