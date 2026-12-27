<script lang="ts">
	import * as Message from '#lib/components/ui/message/index.js';
	import type { MyUIMessage } from '@myfit/api';
	import FilePart from './parts/file.svelte';
	import ReasoningPart from './parts/reasoning.svelte';
	import TextPart from './parts/text.svelte';
	import { cardFor } from './parts/tools/tool-cards.js';
	import { isStaticToolUIPart } from 'ai';
	import { reuseUnchanged } from '#lib/features/assistant/chat/stable-parts.js';

	let { message, active }: { message: MyUIMessage; active: boolean } = $props();

	const isUser = $derived(message.role === 'user');

	// Only the parts that changed re-render as the reply streams in (see `reuseUnchanged`). `shown`
	// holds the parts as last rendered, which the next copy of the message is compared against.
	const shown: { parts: MyUIMessage['parts'] } = { parts: [] };
	const parts = $derived((shown.parts = reuseUnchanged(shown.parts, message.parts)));
	const files = $derived(parts.filter((part) => part.type === 'file'));
</script>

<Message.Root align={isUser ? 'end' : 'start'}>
	<Message.Content>
		<!-- A message's photos come first, side by side. -->
		{#if files.length > 0}
			<div data-slot="message-files" class="flex max-w-76 flex-wrap justify-end gap-2">
				{#each files as part, index (index)}
					<FilePart {part} />
				{/each}
			</div>
		{/if}
		{#each parts as part, index (index)}
			{#if part.type === 'text'}
				<TextPart {part} role={message.role} />
			{:else if part.type === 'reasoning'}
				<ReasoningPart {part} />
			{:else if isStaticToolUIPart(part)}
				{@const Card = cardFor(part)}
				<Card {part} {active} />
			{/if}
		{/each}
	</Message.Content>
</Message.Root>
