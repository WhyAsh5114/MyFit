<script lang="ts">
	import * as Form from '#lib/components/ui/form/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import Switch from '#lib/components/ui/switch/switch.svelte';
	import { nutrientLabel, REQUIRED_NUTRIENTS } from '#lib/features/food-diary/_common/nutrients.js';
	import { m } from '#lib/paraglide/messages.js';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { macrosSchema } from '#lib/features/food-diary/goal/schema.js';
	import PartForm from '../components/part-form.svelte';
	import { useSavePart } from '../components/use-save-part.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const savePart = useSavePart('macros');
	// svelte-ignore state_referenced_locally
	const form = superForm(defaults(data.goal.macros, zod4(macrosSchema)), {
		SPA: true,
		validators: zod4Client(macrosSchema),
		resetForm: false,
		onUpdate: async ({ form }) => {
			if (form.valid) await savePart.save(data.ownerId, { macros: form.data });
		}
	});
	const { form: formData, errors, enhance } = form;

	// Each macro target's form field, beside the nutrient that gives its icon and name.
	const macroFields = [
		{ key: 'carbohydratesG_100g', formField: 'carbsG' },
		{ key: 'fatG_100g', formField: 'fatG' },
		{ key: 'proteinsG_100g', formField: 'proteinG' }
	] as const;
</script>

<PartForm
	part="macros"
	{enhance}
	goal={{ ...data.goal, macros: $formData }}
	isSaving={savePart.isPending}
>
	<div class="flex flex-col gap-2">
		<Form.Field {form} name="quantifier">
			<Form.Control>
				{#snippet children({ props })}
					<Select.Root type="single" name={props.name} bind:value={$formData.quantifier}>
						<Select.Trigger
							{...props}
							class="w-full"
							aria-label={m['foodDiary.targets.macroTargets']()}
						>
							{$formData.quantifier === 'Absolute'
								? m['foodDiary.targets.absolute']()
								: m['foodDiary.targets.percentage']()}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="Percentage">{m['foodDiary.targets.percentage']()}</Select.Item>
							<Select.Item value="Absolute">{m['foodDiary.targets.absolute']()}</Select.Item>
						</Select.Content>
					</Select.Root>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>
		<div class="grid place-items-center">
			{#each macroFields as { key, formField } (key)}
				<Form.Field {form} name={formField}>
					<Form.Control>
						{#snippet children({ props })}
							{@const nutrient = REQUIRED_NUTRIENTS.find((n) => n.key === key)}
							{#if nutrient}
								<ButtonGroup.Root>
									<InputGroup.Root class="w-fit">
										<InputGroup.Addon class="w-26 justify-start">
											<nutrient.icon />
											{nutrientLabel(nutrient.key)}
										</InputGroup.Addon>
										<!-- The group tightens an input after a label, but here a divider sits between them. -->
										<InputGroup.Input
											type="number"
											inputmode="decimal"
											class="border-l pl-3!"
											min={0}
											step={0.1}
											{...props}
											aria-label={nutrientLabel(nutrient.key)}
											bind:value={$formData[formField]}
										/>
										<InputGroup.Addon align="inline-end">
											<InputGroup.Text>
												{$formData.quantifier === 'Percentage' ? '%' : 'g'}
											</InputGroup.Text>
										</InputGroup.Addon>
									</InputGroup.Root>
									<ButtonGroup.Text>
										<Switch
											aria-label={nutrientLabel(nutrient.key)}
											checked={$formData[formField] !== null}
											onCheckedChange={(checked) => {
												if (checked) $formData[formField] = 0;
												else $formData[formField] = null;
											}}
										/>
									</ButtonGroup.Text>
								</ButtonGroup.Root>
							{/if}
						{/snippet}
					</Form.Control>
					<Form.FieldErrors />
				</Form.Field>
			{/each}
		</div>
		<!-- The macros are wrong together, so the error belongs to the form and not to one field. -->
		{#if $errors._errors}
			<p class="text-center text-sm font-medium text-destructive" role="alert">
				{$errors._errors[0]}
			</p>
		{/if}
	</div>
</PartForm>
