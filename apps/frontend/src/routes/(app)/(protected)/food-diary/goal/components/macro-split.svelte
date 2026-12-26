<script lang="ts">
	import { KCAL_PER_GRAM } from '#lib/domain/nutrition/constants.js';
	import type { MacroGramTargets } from '#lib/domain/nutrition/macro-targets.js';
	import { formatNumber } from '#lib/format.js';

	type Props = {
		/** The day's calories before food and logged activity, or null until the body is filled in. */
		kcal: number | null;
		macros: MacroGramTargets;
	};
	let { kcal, macros }: Props = $props();

	// Full class names, so Tailwind finds them.
	const parts = $derived([
		{
			letter: 'C',
			grams: macros.carbsG,
			kcalPerGram: KCAL_PER_GRAM.carbs,
			text: 'text-chart-carbs',
			bar: 'bg-chart-carbs'
		},
		{
			letter: 'F',
			grams: macros.fatG,
			kcalPerGram: KCAL_PER_GRAM.fat,
			text: 'text-chart-fat',
			bar: 'bg-chart-fat'
		},
		{
			letter: 'P',
			grams: macros.proteinG,
			kcalPerGram: KCAL_PER_GRAM.protein,
			text: 'text-chart-protein',
			bar: 'bg-chart-protein'
		}
	]);
	const targeted = $derived(
		parts.flatMap((part) => (part.grams === null ? [] : [{ ...part, grams: part.grams }]))
	);
	/** The whole bar: the goal, or the macros' own calories when they come to more. */
	const barKcal = $derived(
		Math.max(
			kcal ?? 0,
			targeted.reduce((sum, part) => sum + part.grams * part.kcalPerGram, 0)
		)
	);
</script>

{#if targeted.length > 0}
	<div class="flex flex-col gap-2">
		<div class="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
			{#each targeted as part (part.letter)}
				<span
					class={part.bar}
					style:width="{barKcal > 0 ? (part.grams * part.kcalPerGram * 100) / barKcal : 0}%"
				></span>
			{/each}
		</div>
		<div class="flex gap-4 text-sm tabular-nums">
			{#each targeted as part (part.letter)}
				<span><span class={part.text}>{part.letter}</span> {formatNumber(part.grams)} g</span>
			{/each}
		</div>
	</div>
{/if}
