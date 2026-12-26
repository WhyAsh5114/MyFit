<script lang="ts">
	import { resolve } from '$app/paths';
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import type { Row } from '@myfit/shared/client';
	import type { DailyNutritionStats } from '#lib/domain/nutrition/stats.js';
	import {
		ACTIVITY_LABELS,
		bodyLabel,
		formatSignedKcal,
		weightChangeLabel
	} from '#lib/features/food-diary/goal/labels.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import CalorieGoalArch from './calorie-goal-arch.svelte';

	type Props = {
		open: boolean;
		stats: DailyNutritionStats;
		/** The day's own metrics and activity setting, which may be older than the current ones. */
		macroMetrics: Row<'MacroMetrics'>;
		activityType: Row<'ActivityPreferences'>['adjustmentType'];
		isToday: boolean;
	};
	let { open = $bindable(false), stats, macroMetrics, activityType, isToday }: Props = $props();
	let entered = $state(false);

	const dailyChange = $derived(Math.round(stats.dailyCaloricChange));

	const weightSwatch = $derived.by(() => {
		if (dailyChange > 0) return 'bg-primary';
		if (dailyChange < 0) return 'border-[1.5px] border-dashed border-foreground/55';
		return 'border border-foreground/35 bg-muted';
	});

	/** The parts of the goal the user sets. Each opens its own page. */
	const rows = $derived([
		{
			part: 'body',
			title: m['foodDiary.goal.body'](),
			detail: bodyLabel(macroMetrics),
			value: `${formatNumber(stats.bmr)}${m['foodDiary.kcalUnit']()}`,
			swatch: 'bg-foreground/30'
		},
		{
			part: 'activity',
			title: m['foodDiary.activityTitle'](),
			detail: ACTIVITY_LABELS[activityType](),
			value: formatSignedKcal(stats.caloriesBurned),
			swatch: 'bg-foreground/60'
		},
		{
			part: 'weight-change',
			title: m['foodDiary.goal.weightChange'](),
			detail: weightChangeLabel(stats.dailyCaloricChange * 7),
			value: formatSignedKcal(stats.dailyCaloricChange),
			swatch: weightSwatch
		}
	]);
</script>

{#snippet title(text: string, swatch: string)}
	<Item.Title>
		<span class={['size-2 shrink-0 rounded-[2px]', swatch]} aria-hidden="true"></span>
		{text}
	</Item.Title>
{/snippet}

<ResponsiveDialog
	bind:open
	bind:entered
	title={isToday ? m['foodDiary.goalBreakdown.titleToday']() : m['foodDiary.goalBreakdown.title']()}
	description={m['foodDiary.goalBreakdown.description']()}
>
	<div class="flex flex-col gap-2">
		<CalorieGoalArch {stats} ready={entered} />

		<Item.Separator class="my-0" />

		<Item.Group class="gap-0">
			{#each rows as row (row.part)}
				<Item.Root size="xs" class="min-h-11 px-1.5 py-1.5">
					{#snippet child({ props })}
						<a href={resolve(`food-diary/goal/${row.part}`)} {...props}>
							<Item.Content>
								{@render title(row.title, row.swatch)}
								<Item.Description class="pl-4 tabular-nums">{row.detail}</Item.Description>
							</Item.Content>
							<Item.Actions class="tabular-nums">
								{row.value}
								<ChevronRightIcon class="size-4 text-muted-foreground" />
							</Item.Actions>
						</a>
					{/snippet}
				</Item.Root>
			{/each}
			<!-- Worked out from the food, so there is nothing to open. The end padding stands in for the chevron. -->
			<Item.Root size="xs" class="px-1.5 py-1.5">
				<Item.Content>
					{@render title(m['foodDiary.goalBreakdown.tef'](), 'bg-foreground/90')}
					{#if stats.tef.total > 0}
						<!-- The row's total carries the unit, so the split stays clear of it. -->
						<Item.Description class="flex flex-wrap gap-x-3 gap-y-0.5 pl-4 tabular-nums">
							<span class="flex gap-1">
								<span class="text-chart-carbs">C</span>
								{formatNumber(stats.tef.carbs)}
							</span>
							<span class="flex gap-1">
								<span class="text-chart-fat">F</span>
								{formatNumber(stats.tef.fat)}
							</span>
							<span class="flex gap-1">
								<span class="text-chart-protein">P</span>
								{formatNumber(stats.tef.protein)}
							</span>
							{#if stats.tef.alcohol >= 0.5}
								<span>
									{m['nutrient.alcoholG_100g']()}
									{formatNumber(stats.tef.alcohol)}
								</span>
							{/if}
							{#if stats.tef.other >= 0.5}
								<span>
									{m['foodDiary.goalBreakdown.other']()}
									{formatNumber(stats.tef.other)}
								</span>
							{/if}
						</Item.Description>
					{:else}
						<Item.Description class="pl-4">
							{m['foodDiary.goalBreakdown.tefEmpty']()}
						</Item.Description>
					{/if}
				</Item.Content>
				<Item.Actions class="pe-6 tabular-nums">
					{formatSignedKcal(stats.tef.total)}
				</Item.Actions>
			</Item.Root>
		</Item.Group>
	</div>
	{#snippet footer()}
		<Button variant="outline" href={resolve('food-diary/goal')}>
			<PencilIcon />{m['foodDiary.editGoal']()}
		</Button>
	{/snippet}
</ResponsiveDialog>
