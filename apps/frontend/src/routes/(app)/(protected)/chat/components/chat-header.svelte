<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { formatDate } from '#lib/format.js';
	import { cn } from '#lib/utils.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { useCreateChat } from '#lib/features/assistant/chat/mutations/create.js';
	import { useDeleteChat } from '#lib/features/assistant/chat/mutations/delete.js';
	import { Capacitor } from '@capacitor/core';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import MessagesSquareIcon from '@lucide/svelte/icons/messages-square';
	import SquarePenIcon from '@lucide/svelte/icons/square-pen';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import posthog from 'posthog-js';
	import { toast } from 'svelte-sonner';
	import { forgetChat, getChatPageContext } from './chat.svelte';

	type Props = {
		chats: { id: string; title: string; updatedAt: Date }[];
		/** The open chat's title, or `null` while it has no saved message. */
		title: string | null;
	};
	let { chats, title }: Props = $props();

	let open = $state(false);
	let query = $state('');
	let contentRef = $state<HTMLElement | null>(null);
	/** How the trigger was activated, so a finger tap opens the list without raising the keyboard. */
	let triggerInput: string | null = null;
	// Android WebView shrinks `100dvh` atomically when the keyboard opens, while transiently
	// double-subtracting the keyboard height from `visualViewport.height` (which backs
	// `--bits-popover-content-available-height`), causing a 1-frame height collapse flash.
	const isAndroid = Capacitor.getPlatform() === 'android';
	const shown = $derived(
		chats.filter((chat) => chat.title.toLowerCase().includes(query.trim().toLowerCase()))
	);
	const currentId = $derived(page.params.id);

	function handleOpenAutoFocus(event: Event) {
		const isTouch =
			triggerInput === 'touch' ||
			(triggerInput === null && window.matchMedia('(pointer: coarse)').matches);
		if (!isTouch) return;
		event.preventDefault();
		contentRef?.focus({ preventScroll: true });
	}

	const context = getChatPageContext();
	const deleteChat = useDeleteChat();
	const createChat = useCreateChat();
	/** The chat being deleted, for its button's spinner. */
	let deletingId = $state<string | null>(null);

	const chatHref = (id: string) => resolve('/(app)/(protected)/chat/[id]', { id });
	/** A new conversation gets its id now and is saved with its first message. */
	const newChatHref = () => chatHref(crypto.randomUUID());
	// The header stays mounted from chat to chat, so the link gets a new id whenever the open chat
	// changes. Otherwise it would keep pointing at the chat just opened, and tapping it would do nothing.
	const newHref = $derived.by(() => {
		void currentId;
		return newChatHref();
	});

	async function remove(id: string) {
		const wasOpen = id === currentId;
		deletingId = id;
		let deleted;
		try {
			// Before the write, so a response still streaming into it can't save it back.
			if (wasOpen) forgetChat(id);
			deleted = await deleteChat.mutateAsync({ userId: context.session.userId, id });
		} catch {
			return; // The mutation showed a toast.
		} finally {
			deletingId = null;
		}
		posthog.capture('chat_deleted');
		if (wasOpen) {
			open = false;
			await goto(newChatHref(), { replaceState: true });
		}
		if (!deleted) return;
		toast(m['chat.deleted'](), {
			action: {
				label: m['common.undo'](),
				onClick: async () => {
					await createChat.mutateAsync(deleted).catch(() => {});
					if (wasOpen) await goto(chatHref(id));
				}
			}
		});
	}
</script>

<!-- One row: the open chat's title picks another chat, beside the new chat button. -->
<div class="flex items-center gap-2">
	<!-- A fresh search each time it opens. -->
	<Popover.Root
		bind:open
		onOpenChange={(isOpen) => {
			if (isOpen) query = '';
			else triggerInput = null;
		}}
	>
		<Popover.Trigger
			class="min-w-0 flex-1 justify-between font-medium"
			onpointerdown={(event) => (triggerInput = event.pointerType)}
			onkeydown={() => (triggerInput = 'keyboard')}
		>
			{#snippet child({ props })}
				<Button variant="outline" aria-label={m['chat.history']()} {...props}>
					<span class="truncate">{title ?? m['chat.newChatTitle']()}</span>
					<ChevronsUpDownIcon class="text-muted-foreground" />
				</Button>
			{/snippet}
		</Popover.Trigger>
		<!-- Always below the top-pinned trigger; flipping above pushes the popover off-screen when a phone keyboard shrinks the viewport. -->
		<Popover.Content
			bind:ref={contentRef}
			side="bottom"
			align="start"
			avoidCollisions={false}
			collisionPadding={8}
			onOpenAutoFocus={handleOpenAutoFocus}
			class={cn(
				'w-(--bits-popover-anchor-width) max-w-[calc(100vw-2rem)] gap-2 overflow-hidden p-2 transition-none',
				isAndroid
					? 'max-h-[calc(100dvh-env(safe-area-inset-top,0px)-7.5rem)]'
					: 'max-h-(--bits-popover-content-available-height)'
			)}
		>
			<Input
				type="search"
				class="shrink-0"
				bind:value={query}
				placeholder={m['chat.searchHistory']()}
				aria-label={m['chat.searchHistory']()}
			/>
			<!-- Flex shrinks the list to the popover's available height above the keyboard, capped at 50dvh on tall screens. -->
			<ScrollArea
				type="scroll"
				class="flex min-h-0 flex-col"
				viewportClass="max-h-[50dvh] min-h-0 scroll-fade-y overscroll-contain"
			>
				{#each shown as chat (chat.id)}
					<Item.Root
						size="sm"
						class={cn('relative min-h-11 py-0 pe-0', { 'bg-muted': chat.id === currentId })}
					>
						<Item.Content class="min-w-0 py-2">
							<!-- The link covers the row; the delete button sits above it. -->
							<a
								href={chatHref(chat.id)}
								aria-current={chat.id === currentId ? 'page' : undefined}
								onclick={() => (open = false)}
								class="truncate font-medium after:absolute after:inset-0"
							>
								{chat.title}
							</a>
							<Item.Description class="text-xs tabular-nums">
								{formatDate(chat.updatedAt, 'short')}
							</Item.Description>
						</Item.Content>
						<Item.Actions>
							<Button
								variant="ghost"
								size="icon"
								class="relative z-10 size-11 text-muted-foreground"
								aria-label={m['chat.delete']({ title: chat.title })}
								disabled={deletingId !== null}
								onclick={() => remove(chat.id)}
							>
								{#if deletingId === chat.id}<Spinner />{:else}<Trash2Icon />{/if}
							</Button>
						</Item.Actions>
					</Item.Root>
				{:else}
					<Empty.Root class="p-4">
						<Empty.Header>
							<Empty.Media variant="icon"><MessagesSquareIcon /></Empty.Media>
							<Empty.Title>
								{chats.length === 0 ? m['chat.noHistory']() : m['chat.noMatches']()}
							</Empty.Title>
						</Empty.Header>
					</Empty.Root>
				{/each}
			</ScrollArea>
		</Popover.Content>
	</Popover.Root>

	<Button
		variant="outline"
		size="icon"
		aria-label={m['chat.newChat']()}
		disabled={title === null}
		href={newHref}
		onclick={() => posthog.capture('chat_reset')}
	>
		<SquarePenIcon />
	</Button>
</div>
