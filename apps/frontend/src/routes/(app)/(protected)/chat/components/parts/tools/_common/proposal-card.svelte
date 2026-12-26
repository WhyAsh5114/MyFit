<!--
	@component
	A change to saved data, with Cancel and one button that confirms it.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import XIcon from '@lucide/svelte/icons/x';
	import type { Snippet } from 'svelte';

	type Props = {
		title: string;
		description: string;
		confirmLabel: string;
		/** The change deletes something. */
		destructive?: boolean;
		/** The change can't be made as it is, so the user can only cancel. */
		blocked?: boolean;
		pending: boolean;
		/** The user typed something else instead of choosing, so the card no longer asks. */
		skipped: boolean;
		onconfirm: () => void;
		oncancel: () => void;
		children: Snippet;
	};
	const {
		title,
		description,
		confirmLabel,
		destructive = false,
		blocked = false,
		pending,
		skipped,
		onconfirm,
		oncancel,
		children
	}: Props = $props();
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{title}</Card.Title>
		<Card.Description>{description}</Card.Description>
		{#if skipped}
			<Card.Action>
				<Badge variant="outline"><XIcon /> {m['chat.skipped']()}</Badge>
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content class="flex flex-col gap-2.5">
		{@render children()}
	</Card.Content>
	{#if !skipped}
		<Card.Footer class="grid grid-cols-2 gap-2">
			<Button variant="outline" class="min-h-11" disabled={pending} onclick={oncancel}>
				{m['common.cancel']()}
			</Button>
			<Button
				variant={destructive ? 'destructive' : 'default'}
				class="min-h-11"
				disabled={pending || blocked}
				onclick={onconfirm}
			>
				{#if pending}<Spinner />{:else}{confirmLabel}{/if}
			</Button>
		</Card.Footer>
	{/if}
</Card.Root>
