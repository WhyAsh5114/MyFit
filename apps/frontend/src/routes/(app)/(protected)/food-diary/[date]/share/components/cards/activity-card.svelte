<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import type { DayShareSummary } from '#lib/domain/nutrition/share-summary.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import {
		activityAmount,
		activityName
	} from '../../../components/entries-page/activity-labels.js';
	import CalorieGoalArch from '../../../components/entries-page/calorie-goal-arch.svelte';
	import type { SharePrivacy } from '../share-types.js';

	type Props = {
		summary: DayShareSummary;
		privacy: SharePrivacy;
	};

	let { summary, privacy }: Props = $props();

	const centerOverride = $derived.by(() => {
		if (!privacy.hideCalories) {
			return {
				primary: formatNumber(summary.caloriesBurned),
				secondary: m['foodDiary.share.burned']()
			};
		}
		const stepEntry = summary.activities.find((entry) => entry.quantityUnit === 'steps');
		return {
			primary: stepEntry ? formatNumber(stepEntry.quantity) : String(summary.activities.length),
			secondary: stepEntry ? m['foodDiary.activity.dailySteps']() : m['foodDiary.activityTitle']()
		};
	});
</script>

<p class="label-mono text-center">{m['foodDiary.share.energyActivity']()}</p>

<div class="flex justify-center">
	{#if summary.stats}
		<CalorieGoalArch stats={summary.stats} animated={false} showBadge={false} {centerOverride} />
	{:else}
		<div class="flex flex-col items-center py-6">
			<p class="text-4xl leading-none font-semibold tracking-tight tabular-nums">
				{centerOverride.primary}
			</p>
			<p class="mt-1.5 label-mono">{centerOverride.secondary}</p>
		</div>
	{/if}
</div>

<Card.Root class="gap-2 bg-card/80 p-3 backdrop-blur-sm">
	{#if summary.stats && !privacy.hideCalories}
		<div class="grid grid-cols-3 gap-2 tabular-nums">
			<div>
				<p class="label-mono text-[9px]">{m['foodDiary.goalBreakdown.bmr']()}</p>
				<p class="mt-0.5 text-[13px] font-semibold">{formatNumber(summary.stats.bmr)}</p>
			</div>
			<div>
				<p class="label-mono text-[9px]">{m['foodDiary.goalBreakdown.activity']()}</p>
				<p class="mt-0.5 text-[13px] font-semibold">
					{formatNumber(summary.stats.caloriesBurned)}
				</p>
			</div>
			<div>
				<p class="label-mono text-[9px]">{m['foodDiary.share.tefShort']()}</p>
				<p class="mt-0.5 text-[13px] font-semibold">
					{formatNumber(summary.stats.tef.total)}
				</p>
			</div>
		</div>
		<Separator />
	{/if}

	{#if summary.activities.length > 0}
		<div class="flex flex-col gap-2">
			{#each summary.activities.slice(0, 3) as item (item.id)}
				{@const amount = activityAmount(item)}
				<div class="flex items-center justify-between gap-2 text-xs">
					<div class="min-w-0">
						<p class="truncate font-medium">{activityName(item)}</p>
						{#if amount}
							<p class="text-[10px] text-muted-foreground tabular-nums">{amount}</p>
						{/if}
					</div>
					{#if !privacy.hideCalories}
						<span class="shrink-0 font-semibold tabular-nums">
							{formatNumber(item.calories)}
						</span>
					{/if}
				</div>
			{/each}
		</div>
	{:else}
		<p class="py-1 text-center text-xs whitespace-normal text-muted-foreground">
			{m['foodDiary.share.noActivity']()}
		</p>
	{/if}
</Card.Root>
