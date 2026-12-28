<script lang="ts">
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';
	import { deleteAccount } from '#lib/services/account/delete-account.js';
	import { m } from '#lib/paraglide/messages.js';
	import { toast } from 'svelte-sonner';

	let { userId }: { userId: string } = $props();

	const dialog = new HistoryOverlay('delete-account');

	type DeleteState = { kind: 'idle' } | { kind: 'deleting' } | { kind: 'failed'; error: string };
	let status = $state<DeleteState>({ kind: 'idle' });

	function open() {
		status = { kind: 'idle' };
		dialog.open = true;
	}

	async function confirm() {
		status = { kind: 'deleting' };
		try {
			const result = await deleteAccount(userId);
			if (result === 'deleted') toast.success(m['deleteAccount.deleted']());
			else status = { kind: 'failed', error: m['deleteAccount.signedOut']() };
		} catch (error) {
			console.error('Could not delete the account', error);
			status = { kind: 'failed', error: m['deleteAccount.failed']() };
		}
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{m['deleteAccount.title']()}</Card.Title>
		<Card.Description>{m['deleteAccount.description']()}</Card.Description>
		<Card.Action>
			<Button variant="destructive" size="sm" onclick={open}>{m['deleteAccount.open']()}</Button>
		</Card.Action>
	</Card.Header>
</Card.Root>

<ResponsiveDialog
	bind:open={() => dialog.open, (open) => (dialog.open = open)}
	title={m['deleteAccount.confirmTitle']()}
	description={m['deleteAccount.confirmDescription']()}
	dismissible={status.kind !== 'deleting'}
>
	{#if status.kind === 'failed'}
		<p role="alert" class="text-sm text-destructive">{status.error}</p>
	{/if}
	{#snippet footer()}
		<Button
			variant="outline"
			disabled={status.kind === 'deleting'}
			onclick={() => (dialog.open = false)}
		>
			{m['common.cancel']()}
		</Button>
		<Button variant="destructive" disabled={status.kind === 'deleting'} onclick={confirm}>
			{#if status.kind === 'deleting'}<Spinner />{/if}
			{m['deleteAccount.confirm']()}
		</Button>
	{/snippet}
</ResponsiveDialog>
