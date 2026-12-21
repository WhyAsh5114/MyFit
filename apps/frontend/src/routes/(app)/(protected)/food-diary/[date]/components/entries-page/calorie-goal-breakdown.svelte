<script lang="ts">
	import { resolve } from '$app/paths';
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import * as Item from '#lib/components/ui/item/index.js';
	import { CALORIES_PER_KILOGRAM } from '#lib/domain/nutrition/constants.js';
	import type { DailyNutritionStats } from '#lib/domain/nutrition/stats.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import CalorieGoalArch from './calorie-goal-arch.svelte';

	type Props = {
		open: boolean;
		stats: DailyNutritionStats;
	};
	let { open = $bindable(false), stats }: Props = $props();
	let entered = $state(false);

	function formatSignedKcal(value: number) {
		const rounded = Math.round(value);
		if (rounded === 0) return `${formatNumber(0)}${m['foodDiary.kcalUnit']()}`;
		const abs = formatNumber(Math.abs(value));
		return rounded > 0
			? m['foodDiary.goalBreakdown.plusKcal']({ kcal: abs })
			: m['foodDiary.goalBreakdown.minusKcal']({ kcal: abs });
	}

	let dailyChange = $derived(Math.round(stats.dailyCaloricChange));

	let weightGoalTitle = $derived.by(() => {
		if (dailyChange < 0) return m['foodDiary.goalBreakdown.dailyDeficit']();
		if (dailyChange > 0) return m['foodDiary.goalBreakdown.dailySurplus']();
		return m['foodDiary.goalBreakdown.weightGoal']();
	});

	let weightGoalNote = $derived.by(() => {
		if (dailyChange === 0) return m['foodDiary.goalBreakdown.maintain']();
		const weeklyKg = (stats.dailyCaloricChange * 7) / CALORIES_PER_KILOGRAM;
		const abs = formatNumber(Math.abs(weeklyKg), 2);
		const signed = weeklyKg > 0 ? `+${abs}` : `−${abs}`;
		return m['foodDiary.goalBreakdown.weeklyWeightGoal']({ kg: signed });
	});

	let hasTef = $derived(stats.tef.total > 0);

	const linkTextClass =
		'underline decoration-muted-foreground/50 underline-offset-4 group-hover/item:text-foreground group-hover/item:decoration-foreground';
</script>

<ResponsiveDialog
	bind:open
	bind:entered
	title={m['foodDiary.goalBreakdown.title']()}
	description={m['foodDiary.goalBreakdown.description']()}
>
	<div class="flex flex-col gap-2">
		<CalorieGoalArch {stats} ready={entered} />

		<Item.Separator class="my-0" />

		<Item.Group class="gap-0">
			<Item.Root size="xs" class="min-h-11 px-1.5 py-1.5">
				{#snippet child({ props })}
					<a href={resolve('food-diary/goals/metrics')} {...props}>
						<Item.Content>
							<Item.Title class="font-normal text-muted-foreground">
								<span class="size-2 shrink-0 rounded-[2px] bg-foreground/30" aria-hidden="true"
								></span>
								<span class={linkTextClass}>{m['foodDiary.goalBreakdown.bmr']()}</span>
							</Item.Title>
						</Item.Content>
						<Item.Actions class="tabular-nums">
							{formatNumber(stats.bmr)}{m['foodDiary.kcalUnit']()}
						</Item.Actions>
					</a>
				{/snippet}
			</Item.Root>
			<Item.Root size="xs" class="min-h-11 px-1.5 py-1.5">
				{#snippet child({ props })}
					<a href={resolve('food-diary/goals/activity')} {...props}>
						<Item.Content>
							<Item.Title class="font-normal text-muted-foreground">
								<span class="size-2 shrink-0 rounded-[2px] bg-foreground/60" aria-hidden="true"
								></span>
								<span class={linkTextClass}>{m['foodDiary.goalBreakdown.activity']()}</span>
							</Item.Title>
						</Item.Content>
						<Item.Actions class="tabular-nums">
							{formatSignedKcal(stats.caloriesBurned)}
						</Item.Actions>
					</a>
				{/snippet}
			</Item.Root>
			<Item.Root size="xs" class="min-h-11 px-1.5 py-1.5">
				{#snippet child({ props })}
					<a href={resolve('food-diary/goals/targets')} {...props}>
						<Item.Content>
							<Item.Title class="font-normal text-muted-foreground">
								<span
									class={cn(
										'size-2 shrink-0 rounded-[2px]',
										dailyChange > 0 && 'bg-primary',
										dailyChange < 0 && 'border-[1.5px] border-dashed border-foreground/55',
										dailyChange === 0 && 'border border-foreground/35 bg-muted'
									)}
									aria-hidden="true"
								></span>
								<span class={linkTextClass}>{weightGoalTitle}</span>
							</Item.Title>
							<Item.Description class="pl-4">{weightGoalNote}</Item.Description>
						</Item.Content>
						<Item.Actions class="tabular-nums">
							{formatSignedKcal(stats.dailyCaloricChange)}
						</Item.Actions>
					</a>
				{/snippet}
			</Item.Root>
			<Item.Root size="xs" class="items-start px-1.5 py-2">
				<Item.Content>
					<Item.Title class="font-normal text-muted-foreground">
						<span class="size-2 shrink-0 rounded-[2px] bg-foreground/90" aria-hidden="true"></span>
						<span>{m['foodDiary.goalBreakdown.tef']()}</span>
					</Item.Title>
					{#if hasTef}
						<Item.Description class="flex flex-wrap gap-x-3 gap-y-0.5 pl-4 tabular-nums">
							<span class="flex gap-1">
								<span class="text-chart-carbs">C</span>
								{formatNumber(stats.tef.carbs)}{m['foodDiary.kcalUnit']()}
							</span>
							<span class="flex gap-1">
								<span class="text-chart-fat">F</span>
								{formatNumber(stats.tef.fat)}{m['foodDiary.kcalUnit']()}
							</span>
							<span class="flex gap-1">
								<span class="text-chart-protein">P</span>
								{formatNumber(stats.tef.protein)}{m['foodDiary.kcalUnit']()}
							</span>
							{#if stats.tef.alcohol >= 0.5}
								<span>
									{m['nutrient.alcoholG_100g']()}
									{formatNumber(stats.tef.alcohol)}{m['foodDiary.kcalUnit']()}
								</span>
							{/if}
							{#if stats.tef.other >= 0.5}
								<span>
									{m['foodDiary.goalBreakdown.other']()}
									{formatNumber(stats.tef.other)}{m['foodDiary.kcalUnit']()}
								</span>
							{/if}
						</Item.Description>
					{:else}
						<Item.Description class="pl-4"
							>{m['foodDiary.goalBreakdown.tefEmpty']()}</Item.Description
						>
					{/if}
				</Item.Content>
				<Item.Actions class="tabular-nums">
					{formatSignedKcal(stats.tef.total)}
				</Item.Actions>
			</Item.Root>
		</Item.Group>
	</div>
</ResponsiveDialog>
