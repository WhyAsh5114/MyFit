<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Item from '#lib/components/ui/item/index.js';
	import { cn } from '#lib/utils.js';
	import { formatNumber } from '#lib/format.js';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import FlameIcon from '@lucide/svelte/icons/flame';
	import type { Row } from '@myfit/shared/client';
	import {
		isRecentChange,
		revealIfRecent
	} from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { activityAmount, activityName } from './activity-labels.js';
	import FixedActivityDialog from './fixed-activity-dialog.svelte';
	import EntryGroup from './entry-group.svelte';

	type Props = {
		activityEntries: Row<'ActivityEntry'>[];
		macroMetrics: Row<'MacroMetrics'> | null;
		macroTargets: Row<'MacroTargets'> | null;
	};
	let { activityEntries, macroMetrics, macroTargets }: Props = $props();

	const fixedDialog = new HistoryOverlay('fixed-activity');
	let fixed = $derived(activityEntries.find((e) => e.systemGenerated && e.quantityUnit === 'day'));

	let burned = $derived(activityEntries.reduce((sum, entry) => sum + entry.calories, 0));
</script>

<EntryGroup
	id="activity"
	title={m['foodDiary.activityTitle']()}
	kcal={burned}
	entryIds={activityEntries.map((entry) => entry.id)}
	addHref={resolve(`food-diary/${page.params.date}/add-activity`)}
	addLabel={m['foodDiary.logActivity']()}
>
	{#snippet icon()}
		<FlameIcon class="size-4" />
	{/snippet}
	{#each activityEntries as entry (entry.id)}
		{#if entry.systemGenerated}
			<!-- Comes from the activity preferences, so it opens what it adds, not a form. -->
			<Item.Root class="rounded-none border-0 border-t border-border py-3 last:rounded-b-lg">
				{#snippet child({ props })}
					{#if entry.quantityUnit === 'steps'}
						<a href={resolve(`food-diary/${page.params.date}/steps`)} {...props}>
							{@render content(entry)}
						</a>
					{:else}
						<button
							type="button"
							{...props}
							class={cn(props.class as string, 'text-start hover:bg-muted')}
							onclick={() => (fixedDialog.open = true)}
						>
							{@render content(entry)}
						</button>
					{/if}
				{/snippet}
			</Item.Root>
		{:else}
			<Item.Root
				class={cn('rounded-none border-0 border-t border-border py-3 last:rounded-b-lg', {
					'animate-highlight': isRecentChange(entry.id)
				})}
			>
				{#snippet child({ props })}
					<a
						href={resolve(`food-diary/${page.params.date}/edit-activity/${entry.id}`)}
						{...props}
						{@attach revealIfRecent(entry.id)}
					>
						{@render content(entry)}
					</a>
				{/snippet}
			</Item.Root>
		{/if}
	{/each}
</EntryGroup>

{#if fixed}
	<FixedActivityDialog
		bind:open={() => fixedDialog.open, (open) => (fixedDialog.open = open)}
		entry={fixed}
		{activityEntries}
		{macroMetrics}
		{macroTargets}
	/>
{/if}

{#snippet content(entry: Row<'ActivityEntry'>)}
	{@const amount = activityAmount(entry)}
	<Item.Content>
		<Item.Title class="flex w-full">
			<span class="min-w-0 wrap-anywhere">{activityName(entry)}</span>
			<p class="ml-auto font-normal whitespace-nowrap text-muted-foreground tabular-nums">
				<!-- The header's total carries the unit. -->
				{formatNumber(entry.calories)}
			</p>
		</Item.Title>
		{#if amount}
			<Item.Description class="flex w-full text-xs tabular-nums">{amount}</Item.Description>
		{/if}
	</Item.Content>
{/snippet}
