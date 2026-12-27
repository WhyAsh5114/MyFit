<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Message from '#lib/components/ui/message/index.js';
	import * as MessageScroller from '#lib/components/ui/message-scroller/index.js';
	import { endsInStep } from '#lib/features/assistant/chat/group-parts.js';
	import { cn } from '#lib/utils.js';
	import BotMessageSquareIcon from '@lucide/svelte/icons/bot-message-square';
	import { getChatPageContext } from './chat.svelte';
	import ChatMessage from './chat-message.svelte';
	import Thinking from './parts/thinking.svelte';

	const context = getChatPageContext();
	const chat = $derived(context.session.chat);

	const responding = $derived(chat.status === 'submitted' || chat.status === 'streaming');

	// Under a reply that goes on after a tool, the row sits where the next part will appear.
	const statusRow = $derived(
		cn('px-1 pb-2.5', { 'pt-2.5': chat.messages.at(-1)?.role !== 'assistant' })
	);
</script>

<MessageScroller.Provider autoScroll>
	<MessageScroller.Root class="h-auto grow basis-0">
		<MessageScroller.Viewport class="h-auto min-h-0 grow basis-0">
			<MessageScroller.Content class="gap-0 pb-2">
				{#each chat.messages as message, index (message.id)}
					<!-- Each item clips what it paints (content-visibility), so it keeps room for the cards'
						outer ring and shadow, and for the toggles' 44px hit areas, which reach 10px past their
						text. Its padding is also the space between messages. -->
					<MessageScroller.Item messageId={message.id} class="px-1 py-2.5">
						<ChatMessage
							{message}
							active={index === chat.messages.length - 1}
							responding={responding && index === chat.messages.length - 1}
						/>
					</MessageScroller.Item>
				{:else}
					<Empty.Root class="m-auto">
						<Empty.Header>
							<Empty.Media variant="icon">
								<BotMessageSquareIcon />
							</Empty.Media>
							<Empty.Title>{m['chat.greeting']()}</Empty.Title>
							<Empty.Description>
								{m['chat.greetingHint']()}
							</Empty.Description>
						</Empty.Header>
					</Empty.Root>
				{/each}
				<!-- These rows aren't messages, so they repeat the items' padding to line up with them. -->
				{#if chat.status === 'error'}
					<Message.Root class={statusRow}>
						<Message.Content>
							<Bubble.Root variant="destructive">
								<Bubble.Content>{m['chat.error']()}</Bubble.Content>
							</Bubble.Root>
							<Button
								class="w-fit"
								size="sm"
								variant="outline"
								onclick={() => context.session.retry()}
							>
								{m['chat.tryAgain']()}
							</Button>
						</Message.Content>
					</Message.Root>
				{/if}
				<!-- A reply that got as far as a step says it is working on its own line. -->
				{#if chat.status === 'submitted' && !endsInStep(chat.messages.at(-1))}
					<Message.Root class={statusRow}>
						<Message.Content>
							<Thinking />
						</Message.Content>
					</Message.Root>
				{/if}
			</MessageScroller.Content>
		</MessageScroller.Viewport>
		<MessageScroller.Button />
	</MessageScroller.Root>
</MessageScroller.Provider>
