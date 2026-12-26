<script lang="ts">
	import * as Form from '#lib/components/ui/form/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import GroupIcon from '@lucide/svelte/icons/group';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SquarePenIcon from '@lucide/svelte/icons/square-pen';
	import UtensilsIcon from '@lucide/svelte/icons/utensils';
	import { dateProxy, defaults, superForm, type SuperForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { toast } from 'svelte-sonner';
	import type { Snippet } from 'svelte';
	import type { Row } from '@myfit/shared/client';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import FormHeader from '#lib/components/form-header.svelte';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import { foodDetail } from '#lib/components/food/food-detail.js';
	import { combinedPer100g } from '#lib/domain/nutrition/portion.js';
	import { isEmptyNumber } from '#lib/features/food-diary/_common/empty-number.js';
	import {
		logRecipeFormSchema,
		type LogRecipeFormSchema
	} from '#lib/features/food-diary/recipe/model/schema.js';

	type Props = {
		recipe: Row<'Recipe'> & { ingredients: Row<'RecipeIngredient'>[] };
		meals: Row<'Meal'>[];
		initialData: LogRecipeFormSchema;
		formId: string;
		onSubmit: (data: LogRecipeFormSchema) => Promise<void>;
		submit: Snippet<[{ form: SuperForm<LogRecipeFormSchema> }]>;
	};
	let { recipe, meals, initialData, formId, onSubmit, submit }: Props = $props();

	/** How far − and + move the portions. */
	const PORTION_STEP = 0.5;

	// svelte-ignore state_referenced_locally
	const form = superForm(defaults(initialData, zod4(logRecipeFormSchema)), {
		SPA: true,
		validators: zod4Client(logRecipeFormSchema),
		onUpdate: async ({ form }) => {
			if (!form.valid) return toast.error(m['errors.formInvalid']());
			await onSubmit(form.data);
		}
	});
	const { form: formData, enhance } = form;
	const eatenAt = dateProxy(form, 'eatenAt', { format: 'datetime-local' });

	const portions = $derived(
		isEmptyNumber($formData.portions) || $formData.portions <= 0 ? 0 : $formData.portions
	);
	const mix = $derived(combinedPer100g(recipe.ingredients));

	function nudge(by: number) {
		const next = Math.round((portions + by) / PORTION_STEP) * PORTION_STEP;
		$formData.portions = Math.max(PORTION_STEP, next);
	}
</script>

<form use:enhance id={formId} class="flex grow flex-col gap-6">
	<FormHeader title={recipe.name}>
		{#snippet action()}
			<Button
				variant="secondary"
				size="icon"
				href={resolve(`food-diary/recipes/${recipe.id}/edit?${page.url.searchParams.toString()}`)}
				aria-label={m['foodDiary.recipes.edit']()}
			>
				<SquarePenIcon />
			</Button>
		{/snippet}
	</FormHeader>
	<FoodCard
		food={{ ...mix, productName: recipe.name, brands: null }}
		quantityG={mix.quantityG * portions}
	/>
	<div class="flex flex-col gap-2">
		<Form.Field {form} name="portions">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>
						<UtensilsIcon class="size-4" />
						{m['foodDiary.recipes.portions']()}
					</Form.Label>
					<InputGroup.Root>
						<InputGroup.Addon>
							<InputGroup.Button
								type="button"
								size="icon-sm"
								aria-label={m['foodDiary.recipes.fewerPortions']()}
								disabled={portions <= PORTION_STEP}
								onclick={() => nudge(-PORTION_STEP)}
							>
								<MinusIcon />
							</InputGroup.Button>
						</InputGroup.Addon>
						<!-- − and + step the portions, so the browser's own spinner is hidden. -->
						<InputGroup.Input
							{...props}
							type="number"
							inputmode="decimal"
							step={0.01}
							class="[appearance:textfield] text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
							bind:value={$formData.portions}
						/>
						<InputGroup.Addon align="inline-end">
							<InputGroup.Button
								type="button"
								size="icon-sm"
								aria-label={m['foodDiary.recipes.morePortions']()}
								onclick={() => nudge(PORTION_STEP)}
							>
								<PlusIcon />
							</InputGroup.Button>
						</InputGroup.Addon>
					</InputGroup.Root>
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>

		<div class="mb-2 flex flex-col rounded-lg border bg-muted/50">
			{#each recipe.ingredients as ingredient (ingredient.id)}
				<Item.Root size="sm" class="rounded-none border-0 not-last:border-b">
					<Item.Content>
						<Item.Title class="block! w-full! min-w-0 truncate">
							{ingredient.productName}
						</Item.Title>
						<Item.Description class="tabular-nums">
							{foodDetail({ ...ingredient, quantityG: ingredient.quantityG * portions })}
						</Item.Description>
					</Item.Content>
				</Item.Root>
			{/each}
		</div>

		<Form.Field {form} name="eatenAt">
			<Form.Control>
				{#snippet children({ props })}
					<Form.Label>
						<ClockIcon class="size-4" />
						{m['foodDiary.entryEatenAt']()}
					</Form.Label>
					<Input {...props} type="datetime-local" bind:value={$eatenAt} />
				{/snippet}
			</Form.Control>
			<Form.FieldErrors />
		</Form.Field>
		{#if meals.length > 0}
			<Form.Field {form} name="mealId">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>
							<GroupIcon class="size-4" />
							{m['foodDiary.entryMeal']()}
						</Form.Label>
						<Select.Root
							type="single"
							value={$formData.mealId ?? undefined}
							onValueChange={(value) => ($formData.mealId = value === '' ? null : value)}
							allowDeselect
							{...props}
						>
							<Select.Trigger class="w-full">
								{meals.find((meal) => meal.id === $formData.mealId)?.name ??
									m['foodDiary.noMealFilter']()}
							</Select.Trigger>
							<Select.Content>
								<Select.Group>
									{#each meals as meal (meal.id)}
										<Select.Item value={meal.id} label={meal.name}>{meal.name}</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
		{/if}
	</div>

	{@render submit({ form })}
</form>
