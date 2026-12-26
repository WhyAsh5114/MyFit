<script lang="ts">
	import { snapshot } from '$app/navigation';
	import * as Form from '#lib/components/ui/form/index.js';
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
	import { MinusIcon, PlusIcon } from '@lucide/svelte';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { weightChangeSchema } from '#lib/features/food-diary/goal/schema.js';
	import PaceAdvice from '../components/pace-advice.svelte';
	import PartForm from '../components/part-form.svelte';
	import { useSavePart } from '../components/use-save-part.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const savePart = useSavePart('weight-change');
	// svelte-ignore state_referenced_locally
	const form = superForm(defaults(data.goal.weightChange, zod4(weightChangeSchema)), {
		SPA: true,
		validators: zod4Client(weightChangeSchema),
		resetForm: false,
		onUpdate: async ({ form }) => {
			if (form.valid) await savePart.save(data.ownerId, { weightChange: form.data });
		}
	});
	const { form: formData, enhance } = form;

	// The advice links to the docs, so Back returns to the pace being tried.
	snapshot({
		id: 'weight-change',
		capture: () => $formData.weeklyCaloricChange,
		restore: (weeklyCaloricChange) => ($formData.weeklyCaloricChange = weeklyCaloricChange)
	});

	// A saved change that isn't a whole 0.1 kg stays as a stop of its own.
	const stops = $derived(weightChangeStops(kcalToKg(data.goal.weightChange.weeklyCaloricChange)));
	const weightChangeKg = $derived(kcalToKg($formData.weeklyCaloricChange));
	const lowerKg = $derived(nextWeightChange(weightChangeKg, 'down'));
	const higherKg = $derived(nextWeightChange(weightChangeKg, 'up'));

	function setWeightChange(kg: number | null) {
		if (kg !== null) $formData.weeklyCaloricChange = kgToKcal(kg);
	}
</script>

<PartForm
	part="weight-change"
	{enhance}
	goal={{ ...data.goal, weightChange: $formData }}
	isSaving={savePart.isPending}
>
	<Form.Field {form} name="weeklyCaloricChange" class="flex flex-col gap-3 space-y-0">
		<Form.Control>
			{#snippet children({ props })}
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
									kcal: formatNumber($formData.weeklyCaloricChange)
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
						{...props}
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
			{/snippet}
		</Form.Control>
		<PaceAdvice goal={{ ...data.goal, weightChange: $formData }} />
		<Form.FieldErrors />
	</Form.Field>
</PartForm>
