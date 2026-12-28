<script lang="ts">
	import ChatHeader from '../components/chat-header.svelte';
	import ChatInput from '../components/chat-input.svelte';
	import ChatMessages from '../components/chat-messages.svelte';
	import ChatNotice from '../components/chat-notice.svelte';
	import { openChat, setChatPageContext } from '../components/chat.svelte';
	import { agreeToChat, hasAgreedToChat } from '#lib/features/assistant/chat/notice.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let agreed = $derived(hasAgreedToChat(data.ownerId));

	function agree() {
		agreeToChat(data.ownerId);
		agreed = true;
	}

	const meals = $derived(data.meals.map(({ id, name }) => ({ id, name })));
	// A save reruns this page's load, but the open conversation is kept: only another id, or a change
	// from another device, opens another.
	const session = $derived(
		openChat(data.chatId, data.ownerId, data.chat?.messages ?? null, () => meals.map((m) => m.name))
	);

	setChatPageContext({
		get session() {
			return session;
		},
		get meals() {
			return meals;
		}
	});
</script>

{#if agreed}
	<ChatHeader chats={data.chats} title={data.chat?.title ?? null} />
	<ChatMessages />
	<ChatInput />
{:else}
	<ChatNotice onagree={agree} />
{/if}
