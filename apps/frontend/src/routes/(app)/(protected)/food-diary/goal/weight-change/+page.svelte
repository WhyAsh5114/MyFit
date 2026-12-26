<script lang="ts">
	import { snapshot } from '$app/navigation';
	import PaceAdvice from '#lib/components/goal/pace-advice.svelte';
	import WeightChangeStepper from '#lib/components/goal/weight-change-stepper.svelte';
	import * as Form from '#lib/components/ui/form/index.js';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { weightChangeSchema } from '#lib/features/food-diary/goal/schema.js';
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
				<WeightChangeStepper
					{...props}
					bind:weeklyKcal={$formData.weeklyCaloricChange}
					savedKcal={data.goal.weightChange.weeklyCaloricChange}
				/>
			{/snippet}
		</Form.Control>
		<PaceAdvice goal={{ ...data.goal, weightChange: $formData }} />
		<Form.FieldErrors />
	</Form.Field>
</PartForm>
