<script lang="ts">
	import CloudAlertIcon from '@lucide/svelte/icons/cloud-alert';
	import CloudOffIcon from '@lucide/svelte/icons/cloud-off';
	import CloudCheckIcon from '@lucide/svelte/icons/cloud-check';
	import CloudSyncIcon from '@lucide/svelte/icons/cloud-sync';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import RefreshCcwIcon from '@lucide/svelte/icons/refresh-ccw';
	import AlertCircleIcon from '@lucide/svelte/icons/circle-alert';
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import { formatDate } from '#lib/format.js';
	import Badge from '#lib/components/ui/badge/badge.svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { syncWorkerState, watchUnsyncedChanges } from '#lib/services/sync/sync-worker.svelte.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import { authClient } from '#lib/clients/auth-client.js';
	import { onMount } from 'svelte';
	import { online } from 'svelte/reactivity/window';
	import { redirectToLogin } from '#lib/services/account/account-db.js';
	import type { SyncWorkerStatus } from '@prisma-idb/sync-extension-idb/client';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';

	const panel = new HistoryOverlay('sync');
	let hasAnyRetryableUnsynced = $state<boolean>();

	onMount(() => watchUnsyncedChanges((pending) => (hasAnyRetryableUnsynced = pending)));

	const STATUS_LABELS: Record<SyncWorkerStatus, () => string> = {
		idle: m['sync.statusIdle'],
		pulling: m['sync.statusPulling'],
		pushing: m['sync.statusPushing'],
		error: m['sync.statusError'],
		stopped: m['sync.statusStopped']
	};

	let syncStatus = $derived(syncWorkerState.syncStatus);
	let lastSyncTime = $derived(syncWorkerState.lastSyncTime);
	let lastError = $derived(syncWorkerState.lastError);

	const session = authClient.useSession();

	/**
	 * Why changes aren't syncing, when that isn't an error: the browser is offline, or no worker is
	 * running because the session expired (`signedOut`) or couldn't be checked. Edits keep saving
	 * locally either way. `null` while syncing normally or still starting.
	 */
	let paused = $derived.by(() => {
		if (!online.current) return 'offline' as const;
		if (syncStatus !== undefined || $session.isPending) return null;
		if ($session.error) return 'offline' as const;
		return $session.data ? null : ('signedOut' as const);
	});

	let statusLabel = $derived.by(() => {
		if (syncStatus === undefined) return m['sync.statusConnecting']();
		return STATUS_LABELS[syncStatus]();
	});

	let statusVariant = $derived.by(() => {
		if (syncStatus === 'idle' || syncStatus === 'pulling') return 'secondary' as const;
		if (syncStatus === 'pushing') return 'default' as const;
		if ((syncStatus === 'stopped' || syncStatus === 'error') && lastError)
			return 'destructive' as const;
		return 'outline' as const;
	});

	let lastSyncDisplay = $derived.by(() => {
		if (!lastSyncTime) return m['sync.neverSynced']();
		return formatDate(lastSyncTime, 'time');
	});
</script>

<Button
	variant="ghost"
	size="icon"
	onclick={() => (panel.open = true)}
	aria-label={m['sync.title']()}
	class="text-muted-foreground"
>
	{#if paused}
		<CloudOffIcon class="size-5" strokeWidth={1.5} />
	{:else if syncStatus === undefined}
		<Spinner class="size-5 stroke-[1.5]" />
	{:else if syncStatus === 'idle' || syncStatus === 'pulling'}
		<CloudCheckIcon class="size-5" strokeWidth={1.5} />
	{:else if syncStatus === 'pushing'}
		<!-- A push follows every write, so this stays still: sync shouldn't draw the eye. -->
		<CloudSyncIcon class="size-5" strokeWidth={1.5} />
	{:else if syncStatus === 'stopped' || syncStatus === 'error'}
		<CloudAlertIcon class="size-5" strokeWidth={1.5} />
	{/if}
</Button>

<ResponsiveDialog
	bind:open={() => panel.open, (open) => (panel.open = open)}
	title={m['sync.title']()}
>
	{#snippet description()}
		<!-- While paused there is no status to read out, and "Connecting" would be wrong. -->
		{#if paused}
			<span class="sr-only">{m['sync.title']()}</span>
		{:else}
			<Badge variant={statusVariant}>{statusLabel}</Badge>
		{/if}
	{/snippet}
	<div class="flex flex-col gap-3">
		{#if paused}
			<div class="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
				<CloudOffIcon class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
				<span>
					{paused === 'signedOut' ? m['sync.pausedSignedOut']() : m['sync.pausedOffline']()}
				</span>
			</div>
			{#if paused === 'signedOut'}
				<Button
					variant="secondary"
					onclick={() => panel.closeThen(() => void redirectToLogin(page.url))}
				>
					{m['account.logIn']()}
				</Button>
			{/if}
		{/if}
		{#if !paused || lastSyncTime}
			<div class="flex items-center gap-2 text-sm text-muted-foreground">
				<ClockIcon class="size-4 shrink-0" />
				<span>{m['sync.lastSynced']()}</span>
				<span class="ml-auto font-medium text-foreground tabular-nums">{lastSyncDisplay}</span>
			</div>
		{/if}
		{#if lastError && !paused}
			<div class="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
				<AlertCircleIcon class="mt-0.5 size-4 shrink-0" />
				<span class="break-all">{lastError}</span>
			</div>
		{/if}
		{#if
			!paused &&
			hasAnyRetryableUnsynced &&
			syncWorkerState.syncWorker &&
			(syncStatus === 'idle' || syncStatus === 'error')
		}
			<Button
				variant="secondary"
				onclick={() =>
					// The worker's `error` event already reports the failure to `lastError`.
					syncWorkerState.syncWorker?.forceSync().catch(() => {})
				}
			>
				{m['sync.syncNow']()}
				<RefreshCcwIcon />
			</Button>
		{/if}
	</div>
</ResponsiveDialog>
