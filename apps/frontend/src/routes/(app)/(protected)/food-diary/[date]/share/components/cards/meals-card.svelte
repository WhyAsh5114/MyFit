<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import type { DayShareSummary } from '#lib/domain/nutrition/share-summary.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { SharePrivacy } from '../share-types.js';

	type Props = {
		summary: DayShareSummary;
		privacy: SharePrivacy;
	};

	let { summary, privacy }: Props = $props();
</script>

<div class="flex flex-col gap-2">
	<div>
		<p class="label-mono">{m['foodDiary.share.mealSplit']()}</p>
		<p class="text-[19px] leading-tight font-semibold tracking-tight">
			{summary.mealShares.length === 0
				? m['foodDiary.share.noMeals']()
				: summary.mealShares.length === 1
					? m['foodDiary.share.oneMealLogged']()
					: m['foodDiary.share.mealsLogged']({ count: summary.mealShares.length })}
		</p>
	</div>

	<Card.Root class="gap-2.5 bg-card/80 p-3 backdrop-blur-sm">
		{#if summary.mealShares.length > 0}
			{#each summary.mealShares.slice(0, 4) as meal, index (meal.id)}
				{#if index > 0}
					<Separator />
				{/if}
				<div class="flex flex-col gap-1">
					<div class="flex items-baseline justify-between gap-2 text-[12.5px]">
						<span class="truncate font-semibold">
							{meal.name ?? m['foodDiary.noMealFilter']()}
						</span>
						<span class="shrink-0 text-[11.5px] tabular-nums">
							{#if privacy.hideCalories}
								<span class="text-muted-foreground">{formatNumber(meal.percent * 100)}%</span>
							{:else}
								{formatNumber(meal.kcal)}<span class="text-muted-foreground"
									>{m['foodDiary.kcalUnit']()}</span
								>
							{/if}
						</span>
					</div>
					<div class="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
						<div class="h-full bg-chart-carbs" style:width={`${meal.carbsShare * 100}%`}></div>
						<div class="h-full bg-chart-fat" style:width={`${meal.fatShare * 100}%`}></div>
						<div class="h-full bg-chart-protein" style:width={`${meal.proteinShare * 100}%`}></div>
					</div>
					<div class="flex gap-2.5 text-[10px] text-muted-foreground tabular-nums">
						<span><span class="text-chart-carbs">C</span> {formatNumber(meal.carbsG)}g</span>
						<span><span class="text-chart-fat">F</span> {formatNumber(meal.fatG)}g</span>
						<span><span class="text-chart-protein">P</span> {formatNumber(meal.proteinG)}g</span>
					</div>
				</div>
			{/each}
		{:else}
			<p class="py-4 text-center text-xs whitespace-normal text-muted-foreground">
				{m['foodDiary.share.noMeals']()}
			</p>
		{/if}
	</Card.Root>
</div>
