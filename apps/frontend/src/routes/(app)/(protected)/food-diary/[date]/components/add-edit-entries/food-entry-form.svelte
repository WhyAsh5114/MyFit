<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import FolderPenIcon from '@lucide/svelte/icons/folder-pen';
	import HexagonIcon from '@lucide/svelte/icons/hexagon';
	import WeightTildeIcon from '@lucide/svelte/icons/weight-tilde';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { superForm, defaults, type SuperForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import {
		foodEntryFormSchema,
		type FoodEntryFormSchema
	} from '#lib/features/food-diary/food-entry/model/schema.js';
	import TimeAndMealFields from '../../../components/time-and-meal-fields.svelte';
	import FormHeader from '#lib/components/form-header.svelte';
	import ModifyNutritionalInfoSheet from './modify-nutritional-info-sheet.svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import type { Snippet } from 'svelte';
	import { amountOf, gramsFor, servingGrams, unitOf } from '#lib/domain/nutrition/serving.js';
	import { formatAmount, round } from '#lib/format.js';
	import { EMPTY_NUMBER, isEmptyNumber } from '#lib/features/food-diary/_common/empty-number.js';
	import { cn } from '#lib/utils.js';
	import type { Row } from '@myfit/shared/client';

	type Props = {
		initialData?: FoodEntryFormSchema;
		/** When `initialData` is absent: the time a new entry starts at. */
		defaultEatenAt?: Date;
		/** When `initialData` is absent: the meal a new entry starts in. */
		defaultMealId?: string | null;
		formId: string;
		onSubmit: (data: FoodEntryFormSchema) => Promise<void>;
		submit: Snippet<[{ form: SuperForm<FoodEntryFormSchema> }]>;
		allowProductEdit: boolean;
		meals: Row<'Meal'>[];
	};
	let {
		initialData,
		defaultEatenAt,
		defaultMealId,
		onSubmit,
		submit,
		allowProductEdit,
		formId,
		meals
	}: Props = $props();

	// svelte-ignore state_referenced_locally
	const form = superForm(
		defaults(
			initialData
				? foodEntryFormSchema.parse(initialData)
				: { eatenAt: defaultEatenAt, mealId: defaultMealId },
			zod4(foodEntryFormSchema)
		),
		{
			SPA: true,
			validators: zod4Client(foodEntryFormSchema),
			onUpdate: async ({ form }) => {
				if (!form.valid) return toast.error(m['errors.formInvalid']());
				await onSubmit(form.data);
			}
		}
	);

	const { form: formData, enhance } = form;

	const unitLabel = (unit: 'g' | 'serving') =>
		unit === 'g' ? m['foodDiary.unitGrams']() : m['foodDiary.unitServing']();

	const oneServingG = $derived(servingGrams($formData));
	const unit = $derived(unitOf($formData));

	let displayQuantityG = $derived.by(() => {
		if (isEmptyNumber($formData.quantityG)) return '';
		return round(amountOf($formData));
	});

	function handleQuantityGChange(e: Event & { currentTarget: EventTarget & HTMLInputElement }) {
		const value = e.currentTarget.valueAsNumber;
		$formData.quantityG = Number.isFinite(value)
			? gramsFor($formData, Math.max(value, 0))
			: EMPTY_NUMBER;
	}
</script>

<form use:enhance id={formId} class="flex grow flex-col gap-6">
	<FormHeader
		title={$formData.productName || m['foodDiary.noName']()}
		description={$formData.brands ?? m['foodDiary.noBrand']()}
	>
		{#snippet action()}
			<ModifyNutritionalInfoSheet {form} />
		{/snippet}
	</FormHeader>
	<FoodCard food={$formData} quantityG={$formData.quantityG} />
	<div class="grid grid-cols-2 gap-2">
		{#if allowProductEdit}
			<Form.Field {form} name="productName">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<FolderPenIcon class="size-4" />
							{m['foodDiary.entryProductName']()}
						</Form.Label>
						<InputGroup.Root>
							<InputGroup.Input {...props} type="text" bind:value={$formData.productName} />
						</InputGroup.Root>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="brands">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<HexagonIcon class="size-4" />
							{m['foodDiary.entryBrands']()}
						</Form.Label>
						<InputGroup.Root>
							<InputGroup.Input {...props} type="text" bind:value={$formData.brands} />
						</InputGroup.Root>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
		{/if}
		<Form.Field {form} name="quantityG" class="col-span-full">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>
						<WeightTildeIcon class="size-4" />
						{m['foodDiary.entryQuantity']()}
					</Form.Label>
					<InputGroup.Root>
						<InputGroup.Input
							{...props}
							type="number"
							inputmode="decimal"
							step={0.01}
							value={displayQuantityG}
							oninput={handleQuantityGChange}
						/>
						<InputGroup.Addon align="inline-end">
							{#if oneServingG !== null}
								<!-- Like the unit pickers in the metrics form. -->
								<DropdownMenu.Root>
									<DropdownMenu.Trigger>
										{#snippet child({ props })}
											<InputGroup.Button
												{...props}
												variant="ghost"
												aria-label={m['foodDiary.metrics.unit']()}
											>
												{unitLabel(unit)}
												<ChevronDownIcon />
											</InputGroup.Button>
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end">
										<DropdownMenu.Item onclick={() => ($formData.preferredUnit = 'g')}>
											{unitLabel('g')}
										</DropdownMenu.Item>
										<DropdownMenu.Item onclick={() => ($formData.preferredUnit = 'serving')}>
											{unitLabel('serving')}
										</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							{:else}
								{unitLabel('g')}
							{/if}
						</InputGroup.Addon>
					</InputGroup.Root>
				{/snippet}
			</Form.Control>
			{#if oneServingG !== null}
				<Form.Description>
					{#if unit === 'g'}
						{@const servings = round($formData.quantityG / oneServingG)}
						{servings === 1
							? m['foodDiary.aboutOneServing']()
							: m['foodDiary.aboutServings']({ count: servings })}
						<br />
					{/if}
					<p class={cn({ 'text-xs': unit === 'g' })}>
						{m['foodDiary.oneServing']({
							size: $formData.servingSize || `${formatAmount(oneServingG)} g`
						})}
					</p>
				</Form.Description>
			{/if}
			<Form.FieldErrors />
		</Form.Field>
		<TimeAndMealFields {form} {meals} />
	</div>

	{@render submit({ form })}
</form>
