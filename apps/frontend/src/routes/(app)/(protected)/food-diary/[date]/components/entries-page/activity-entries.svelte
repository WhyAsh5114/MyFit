<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Item from '#lib/components/ui/item/index.js';
	import { cn } from '#lib/utils.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import FlameIcon from '@lucide/svelte/icons/flame';
	import type { Row } from '@myfit/shared/client';
	import {
		isRecentChange,
		revealIfRecent
	} from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { activityAmount, activityName } from './activity-labels.js';
	import EntryGroup from './entry-group.svelte';

	type Props = {
		activityEntries?: Row<'ActivityEntry'>[];
	};
	let { activityEntries }: Props = $props();

	let burned = $derived((activityEntries ?? []).reduce((sum, entry) => sum + entry.calories, 0));
</script>

<EntryGroup
	id="activity"
	title={m['foodDiary.activityTitle']()}
	kcal={burned}
	entryIds={(activityEntries ?? []).map((entry) => entry.id)}
	addHref={resolve(`food-diary/${page.params.date}/add-activity`)}
	addLabel={m['foodDiary.logActivity']()}
>
	{#snippet icon()}
		<FlameIcon class="size-4" />
	{/snippet}
	{#each activityEntries as entry (entry.id)}
		{#if entry.systemGenerated}
			<!-- Comes from the activity preferences, so it is changed in Goals and not here. -->
			<Item.Root class="rounded-none border-0 border-t border-border py-3">
				{@render content(entry)}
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
