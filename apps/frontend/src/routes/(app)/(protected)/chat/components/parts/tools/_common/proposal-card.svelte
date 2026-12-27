<!--
	@component
	A change to saved data, with Cancel and one button that confirms it. A card that stays once it is
	answered says how it went in a badge.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import XIcon from '@lucide/svelte/icons/x';
	import type { Snippet } from 'svelte';
	import type { ProposalStatus } from '../tool-part.js';

	type Props = {
		title: string;
		description?: string;
		confirmLabel: string;
		/** The change deletes something. */
		destructive?: boolean;
		/** The change can't be made as it is, so the user can only cancel. */
		blocked?: boolean;
		pending: boolean;
		status: ProposalStatus;
		/** The badge once it is done, on a card that stays. */
		doneLabel?: string;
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
		status,
		doneLabel,
		onconfirm,
		oncancel,
		children
	}: Props = $props();
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title class="wrap-anywhere">{title}</Card.Title>
		{#if description}<Card.Description>{description}</Card.Description>{/if}
		{#if status !== 'asking'}
			<Card.Action>
				{#if status === 'done'}
					<Badge variant="secondary"><CheckIcon /> {doneLabel}</Badge>
				{:else}
					<Badge variant="outline">
						<XIcon />
						{status === 'skipped' ? m['chat.skipped']() : m['chat.cancelled']()}
					</Badge>
				{/if}
			</Card.Action>
		{/if}
	</Card.Header>
	<Card.Content class="flex flex-col gap-2.5">
		{@render children()}
	</Card.Content>
	{#if status === 'asking'}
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
