<script lang="ts">
	import MacroSplit from '#lib/components/goal/macro-split.svelte';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import { macroGramTargets } from '#lib/domain/nutrition/macro-targets.js';
	import { macrosLabel } from '#lib/features/food-diary/goal/labels.js';
	import type { Goal } from '#lib/features/food-diary/goal/schema.js';
	import { goalStats } from '#lib/features/food-diary/goal/stats.js';
	import { m } from '#lib/paraglide/messages.js';
	import { getOnboarding } from '../components/onboarding.svelte.js';
	import StepForm from '../components/step-form.svelte';

	const onboarding = getOnboarding();
	const macros = $derived(onboarding.draft.macros);
	const kcal = $derived(goalStats(onboarding.goal)?.calorieGoal ?? null);

	const percent = (carbsG: number, fatG: number, proteinG: number): Goal['macros'] => ({
		quantifier: 'Percentage',
		carbsG,
		fatG,
		proteinG
	});
	const PRESETS = [
		{ value: 'highProtein', label: m['onboarding.highProtein'], macros: percent(30, 30, 40) },
		{ value: 'balanced', label: m['onboarding.balanced'], macros: percent(45, 30, 25) },
		{ value: 'lowerCarb', label: m['onboarding.lowerCarb'], macros: percent(20, 40, 40) }
	] as const;

	/** Empty for a split of the user's own, which stays until another is chosen. */
	const preset = $derived(
		PRESETS.find((preset) => macrosLabel(preset.macros) === macrosLabel(macros))?.value ?? ''
	);

	function choose(value: string) {
		const chosen = PRESETS.find((preset) => preset.value === value);
		if (chosen) onboarding.draft.macros = { ...chosen.macros };
	}
</script>

<StepForm
	title={m['foodDiary.goal.macros']()}
	description={m['onboarding.macrosDescription']()}
	submitLabel={m['onboarding.openDiary']()}
	onSubmit={(options) => onboarding.finishStep({ macros: $state.snapshot(macros) }, options)}
>
	<MacroSplit {kcal} macros={macroGramTargets(macros, kcal)} />
	<RadioGroup.Root
		bind:value={() => preset, choose}
		class="gap-2"
		aria-label={m['foodDiary.goal.macros']()}
	>
		{#each PRESETS as { value, label, macros } (value)}
			<Label
				for="preset-{value}"
				class="flex min-h-11 items-start gap-3 rounded-lg border bg-card p-3 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5"
			>
				<RadioGroup.Item {value} id="preset-{value}" class="mt-0.5" />
				<span class="flex flex-col gap-1">
					{label()}
					<span class="text-xs font-normal text-muted-foreground tabular-nums">
						{macrosLabel(macros)}
					</span>
				</span>
			</Label>
		{/each}
	</RadioGroup.Root>
</StepForm>
