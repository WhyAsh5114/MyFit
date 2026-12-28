<!--
	@component
	The row under a finished reply: copy it, like it, dislike it (which reports it), or ask for another.
-->
<script lang="ts">
	import CopyIcon from '@lucide/svelte/icons/copy';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import ThumbsDownIcon from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUpIcon from '@lucide/svelte/icons/thumbs-up';
	import type { MyUIMessage } from '@myfit/api';
	import posthog from 'posthog-js';
	import { toast } from 'svelte-sonner';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { canRegenerate } from '#lib/features/assistant/chat/model.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getChatPageContext } from './chat.svelte';

	type Props = {
		message: MyUIMessage;
		/** The last message, the only one that can be asked for again. */
		active: boolean;
	};
	let { message, active }: Props = $props();

	const context = getChatPageContext();
	const text = $derived(
		message.parts.flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('\n\n')
	);

	// After an error, Try again takes its place.
	const regenerable = $derived(
		active && context.session.chat.status === 'ready' && canRegenerate(message)
	);

	let rating = $state<'liked' | 'reported' | null>(null);

	const REASONS = {
		harmful: m['chat.reportHarmful'],
		wrong: m['chat.reportWrong'],
		other: m['chat.reportOther']
	};

	// Icons with no box, each in the middle of its 44px. The row starts 14px early, so the first icon
	// lines up with the reply's text. The message clips the start of that button (see DESIGN.md).
	const ACTION =
		'h-6 w-11 px-0 text-muted-foreground hover:bg-transparent aria-expanded:bg-transparent disabled:opacity-100 dark:hover:bg-transparent [&_svg]:size-4';

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch (error) {
			toast.error(m['chat.copyFailed']());
			console.error('Could not copy the reply', error);
			return;
		}
		toast.success(m['chat.replyCopied']());
	}

	// Both send where the reply is, never what it says: the text stays in our own database.
	const place = () => ({ chat_id: context.session.id, message_id: message.id });

	function like() {
		posthog.capture('chat_reply_liked', place());
		rating = 'liked';
	}

	function report(reason: string) {
		posthog.capture('chat_reply_reported', { reason, ...place() });
		rating = 'reported';
		toast.success(m['chat.reported']());
	}
</script>

<div class="-ms-3.5 flex">
	{#if text}
		<Button variant="ghost" class={ACTION} aria-label={m['chat.copyReply']()} onclick={copy}>
			<CopyIcon />
		</Button>
	{/if}
	<Button
		variant="ghost"
		class={ACTION}
		disabled={rating === 'liked'}
		aria-label={m['chat.like']()}
		onclick={like}
	>
		<ThumbsUpIcon class={{ 'fill-current': rating === 'liked' }} />
	</Button>
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					variant="ghost"
					class={ACTION}
					{...props}
					disabled={rating === 'reported'}
					aria-label={m['chat.dislike']()}
				>
					<ThumbsDownIcon class={{ 'fill-current': rating === 'reported' }} />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="w-auto">
			<DropdownMenu.Label>{m['chat.report']()}</DropdownMenu.Label>
			{#each Object.entries(REASONS) as [reason, label] (reason)}
				<DropdownMenu.Item onSelect={() => report(reason)}>{label()}</DropdownMenu.Item>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	{#if regenerable}
		<Button
			variant="ghost"
			class={ACTION}
			aria-label={m['chat.regenerate']()}
			onclick={() => context.session.chat.regenerate()}
		>
			<RefreshCwIcon />
		</Button>
	{/if}
</div>
