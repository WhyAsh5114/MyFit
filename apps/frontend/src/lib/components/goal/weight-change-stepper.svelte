<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import {
		kcalToKg,
		kgToKcal,
		nextWeightChange,
		weightChangeStops
	} from '#lib/domain/nutrition/weight-change.js';
	import { formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import PlusIcon from '@lucide/svelte/icons/plus';

	type Props = {
		/** The weight change, as the calories it adds or takes away in a week. */
		weeklyKcal: number;
		/** The saved change. One that isn't a whole 0.1 kg stays as a stop of its own. */
		savedKcal: number;
		/** For a form field around it. */
		id?: string;
		name?: string;
	};
	let { weeklyKcal = $bindable(), savedKcal, ...restProps }: Props = $props();

	const stops = $derived(weightChangeStops(kcalToKg(savedKcal)));
	const weightChangeKg = $derived(kcalToKg(weeklyKcal));
	const lowerKg = $derived(nextWeightChange(weightChangeKg, 'down'));
	const higherKg = $derived(nextWeightChange(weightChangeKg, 'up'));

	function setWeightChange(kg: number | null) {
		if (kg !== null) weeklyKcal = kgToKcal(kg);
	}
</script>

<div class="grid w-full gap-2 rounded-lg border bg-muted/50 p-4">
	<div class="flex items-center justify-between gap-2">
		<Button
			type="button"
			variant="outline"
			size="icon"
			class="size-11"
			aria-label={m['foodDiary.targets.weightChangeDown']()}
			disabled={lowerKg === null}
			onclick={() => setWeightChange(lowerKg)}
		>
			<MinusIcon />
		</Button>
		<p class="text-center" aria-live="polite">
			<span class="text-2xl font-semibold tabular-nums">
				{formatNumber(weightChangeKg, 2)}&nbsp;kg
			</span>
			<br />
			<span class="text-sm whitespace-pre-line text-muted-foreground tabular-nums">
				{m['foodDiary.targets.weeklyBalance']({
					kcal: formatNumber(weeklyKcal)
				})}
			</span>
		</p>
		<Button
			type="button"
			variant="outline"
			size="icon"
			class="size-11"
			aria-label={m['foodDiary.targets.weightChangeUp']()}
			disabled={higherKg === null}
			onclick={() => setWeightChange(higherKg)}
		>
			<PlusIcon />
		</Button>
	</div>
	<Slider
		{...restProps}
		class="h-11"
		type="single"
		aria-label={m['foodDiary.targets.weightChangePerWeek']()}
		min={stops[0]}
		max={stops.at(-1)}
		step={stops}
		value={weightChangeKg}
		onValueChange={setWeightChange}
	/>
</div>
