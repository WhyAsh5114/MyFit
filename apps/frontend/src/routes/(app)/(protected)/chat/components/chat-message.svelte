<script lang="ts">
	import * as Message from '#lib/components/ui/message/index.js';
	import type { MyUIMessage } from '@myfit/api';
	import FilePart from './parts/file.svelte';
	import Steps from './parts/steps.svelte';
	import ReplyActions from './reply-actions.svelte';
	import TextPart from './parts/text.svelte';
	import CreateFoodEntries from './parts/tools/food-entry/create-many.svelte';
	import { cardFor } from './parts/tools/tool-cards.js';
	import { isStaticToolUIPart } from 'ai';
	import { groupParts } from '#lib/features/assistant/chat/group-parts.js';
	import { reuseUnchanged } from '#lib/features/assistant/chat/stable-parts.js';

	type Props = {
		message: MyUIMessage;
		/** The last message, which the user can still answer. */
		active: boolean;
		/** The reply to it, or more of it, is on its way. */
		responding: boolean;
	};
	let { message, active, responding }: Props = $props();

	const isUser = $derived(message.role === 'user');

	// Only the parts that changed re-render as the reply streams in (see `reuseUnchanged`). `shown`
	// holds the parts as last rendered, which the next copy of the message is compared against.
	const shown: { parts: MyUIMessage['parts'] } = { parts: [] };
	const parts = $derived((shown.parts = reuseUnchanged(shown.parts, message.parts)));
	const groups = $derived(groupParts(parts));
	const files = $derived(parts.filter((part) => part.type === 'file'));
</script>

<Message.Root align={isUser ? 'end' : 'start'}>
	<Message.Content>
		<!-- A message's photos come first, side by side. -->
		{#if files.length > 0}
			<div data-slot="message-files" class="flex max-w-76 flex-wrap justify-end gap-2">
				{#each files as part, index (index)}
					<FilePart {part} id={`${message.id}-${index}`} />
				{/each}
			</div>
		{/if}
		{#each groups as group, index (group.key)}
			{#if 'foods' in group}
				<CreateFoodEntries parts={group.foods} {active} />
			{:else if 'steps' in group}
				<Steps steps={group.steps} working={responding && index === groups.length - 1} />
			{:else if group.part.type === 'text'}
				<TextPart part={group.part} role={message.role} />
			{:else if isStaticToolUIPart(group.part)}
				{@const Card = cardFor(group.part)}
				<Card part={group.part} {active} />
			{/if}
		{/each}
		{#if !isUser && !responding}
			<ReplyActions {message} {active} />
		{/if}
	</Message.Content>
</Message.Root>
