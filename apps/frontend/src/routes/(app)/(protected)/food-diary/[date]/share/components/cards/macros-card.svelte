<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import type { DayShareSummary } from '#lib/domain/nutrition/share-summary.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CalorieGauge from '../../../components/entries-page/calorie-gauge.svelte';
	import type { SharePrivacy } from '../share-types.js';

	type Props = {
		summary: DayShareSummary;
		privacy: SharePrivacy;
		finished: boolean;
	};

	let { summary, privacy, finished }: Props = $props();

	const labelOverride = $derived.by(() => {
		if (privacy.hideCalories && summary.target !== null && summary.target > 0) {
			return {
				primary: `${formatNumber((summary.eaten.kcal / summary.target) * 100)}%`,
				secondary: m['foodDiary.share.ofGoal']()
			};
		}
		if (privacy.hideTargets && !privacy.hideCalories) {
			return {
				primary: formatNumber(summary.eaten.kcal),
				secondary: m['foodDiary.gaugeEaten']()
			};
		}
		return undefined;
	});

	const rows = $derived([
		{
			key: 'carbs',
			label: m['macro.carbs'](),
			dot: 'bg-chart-carbs',
			bar: '*:data-[slot=progress-indicator]:bg-chart-carbs',
			amount: summary.eaten.carbsG,
			target: summary.macroTargets.carbsG,
			met: false
		},
		{
			key: 'fat',
			label: m['macro.fat'](),
			dot: 'bg-chart-fat',
			bar: '*:data-[slot=progress-indicator]:bg-chart-fat',
			amount: summary.eaten.fatG,
			target: summary.macroTargets.fatG,
			met: false
		},
		{
			key: 'protein',
			label: m['macro.protein'](),
			dot: 'bg-chart-protein',
			bar: '*:data-[slot=progress-indicator]:bg-chart-protein',
			amount: summary.eaten.proteinG,
			target: summary.macroTargets.proteinG,
			met: summary.proteinMet
		}
	]);
</script>

<div class="text-center">
	<p class="label-mono">
		{finished ? m['foodDiary.share.dayMacros']() : m['foodDiary.share.todayMacros']()}
	</p>
	{#if !privacy.hideCalories}
		<p class="mt-0.5 text-[13px] tabular-nums">
			{formatNumber(summary.eaten.kcal)}{#if !privacy.hideTargets && summary.target !== null}
				<span class="text-muted-foreground">&nbsp;/&nbsp;{formatNumber(summary.target)}</span>
			{/if}
			<span class="text-muted-foreground">{m['foodDiary.kcalUnit']()}</span>
		</p>
	{/if}
</div>

<div class="flex justify-center">
	<CalorieGauge
		consumed={summary.eaten.kcal}
		target={summary.target}
		eaten={summary.eaten}
		status={summary.status}
		animated={false}
		showTick={!privacy.hideTargets}
		{labelOverride}
	/>
</div>

<Card.Root class="gap-2.5 bg-card/80 p-3 backdrop-blur-sm">
	{#each rows as row (row.key)}
		<div class="flex flex-col gap-1">
			<div class="flex items-baseline justify-between gap-2 text-xs">
				<span class="flex items-center gap-1.5 font-medium">
					<span class={cn('size-2 shrink-0 rounded-[2px]', row.dot)} aria-hidden="true"></span>
					{row.label}
				</span>
				<span class="flex items-center gap-1 tabular-nums">
					<span>
						{formatNumber(row.amount)}{#if !privacy.hideTargets && row.target !== null}
							<span class="text-muted-foreground">
								&nbsp;/&nbsp;{formatNumber(row.target)}{m['foodDiary.macroGrams']()}
							</span>
						{:else}
							<span class="text-muted-foreground">{m['foodDiary.macroGrams']()}</span>
						{/if}
					</span>
					{#if row.met && !privacy.hideTargets}
						<CheckIcon
							class="size-3 shrink-0 text-success-ink"
							aria-label={m['foodDiary.micronutrientMet']()}
						/>
					{/if}
				</span>
			</div>
			<Progress
				value={row.target === null ? 0 : Math.min(row.amount, row.target)}
				max={row.target || 1}
				class={cn('h-1.5', row.bar)}
				aria-label={row.label}
			/>
		</div>
	{/each}
</Card.Root>
