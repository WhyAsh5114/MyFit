<script lang="ts">
	import Button from '#lib/components/ui/button/button.svelte';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import CheckIcon from '@lucide/svelte/icons/check';
	import PlusIcon from '@lucide/svelte/icons/plus';

	let foods = $state([
		{
			name: m['home.oats'],
			grams: 60,
			kcal: 222,
			carbsG: 40,
			fatG: 4,
			proteinG: 8,
			added: false
		},
		{
			name: m['home.yogurt'],
			grams: 150,
			kcal: 98,
			carbsG: 6,
			fatG: 1,
			proteinG: 15,
			added: false
		},
		{
			name: m['home.banana'],
			grams: 138,
			kcal: 123,
			carbsG: 32,
			fatG: 0,
			proteinG: 2,
			added: false
		}
	]);

	const totals = $derived.by(() => {
		let kcal = 0;
		let carbsG = 0;
		let fatG = 0;
		let proteinG = 0;
		for (const food of foods) {
			if (!food.added) continue;
			kcal += food.kcal;
			carbsG += food.carbsG;
			fatG += food.fatG;
			proteinG += food.proteinG;
		}
		return { kcal, carbsG, fatG, proteinG };
	});
</script>

<div class="flex flex-col gap-3">
	<!-- Mirrors the real Diary meal header in food-entries.svelte. -->
	<div class="flex flex-col gap-1 rounded-lg border bg-card px-4 py-3">
		<p class="font-semibold">{m['foodDiary.defaultMealBreakfast']()}</p>
		<output class="flex w-full gap-3 text-xs text-muted-foreground tabular-nums" aria-atomic="true">
			<span class="flex gap-1">
				<span class="text-chart-carbs">C</span>
				{formatNumber(totals.carbsG)}g
			</span>
			<span class="flex gap-1">
				<span class="text-chart-fat">F</span>
				{formatNumber(totals.fatG)}g
			</span>
			<span class="flex gap-1">
				<span class="text-chart-protein">P</span>
				{formatNumber(totals.proteinG)}g
			</span>
			<span class="ml-auto whitespace-nowrap">
				{formatNumber(totals.kcal)}{m['foodDiary.kcalUnit']()}
			</span>
		</output>
	</div>

	<!-- Mirrors the Your foods rows in food-row.svelte. -->
	<div class="flex flex-col gap-2">
		<p class="label-mono">{m['home.sampleBreakfast']()}</p>
		{#each foods as food (food.name)}
			<div class="flex items-center justify-between gap-4 rounded-lg border bg-card px-4 py-2.5">
				<div>
					<p class="text-sm font-medium">{food.name()}</p>
					<p class="text-xs text-muted-foreground tabular-nums">
						{m['home.portion']({
							grams: formatNumber(food.grams),
							calories: formatNumber(food.kcal)
						})}
					</p>
				</div>
				<Button
					variant="outline"
					size="icon"
					class="rounded-full aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-primary motion-reduce:active:translate-y-0"
					aria-label={food.name()}
					aria-pressed={food.added}
					onclick={() => (food.added = !food.added)}
				>
					<PlusIcon
						aria-hidden="true"
						class="transition-[scale,opacity] duration-150 ease-out group-aria-pressed/button:scale-95 group-aria-pressed/button:opacity-0 group-aria-pressed/button:duration-100"
					/>
					<CheckIcon
						aria-hidden="true"
						class="absolute scale-95 opacity-0 transition-[scale,opacity] duration-100 ease-out group-aria-pressed/button:scale-100 group-aria-pressed/button:opacity-100 group-aria-pressed/button:duration-150"
					/>
				</Button>
			</div>
		{/each}
	</div>
</div>
