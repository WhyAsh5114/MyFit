<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Form from '#lib/components/ui/form/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Accordion from '#lib/components/ui/accordion/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { SaladIcon } from '@lucide/svelte';
	import { defaults, superForm, type SuperForm } from 'sveltekit-superforms';
	import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
	import { toast } from 'svelte-sonner';
	import type { Snippet } from 'svelte';
	import type { Row } from '@myfit/shared/client';
	import { m } from '#lib/paraglide/messages.js';
	import FoodCard from '#lib/components/food/food-card.svelte';
	import { combinedPer100g, forQuantity } from '#lib/domain/nutrition/portion.js';
	import type { HistoryFood } from '#lib/domain/food-history/rank.js';
	import { heaviestFirst } from '#lib/features/food-diary/recipe/sort.js';
	import {
		recipeFormSchema,
		type RecipeFormSchema,
		type RecipeIngredientSchema
	} from '#lib/features/food-diary/recipe/model/schema.js';
	import IngredientRow from './ingredient-row.svelte';
	import AddFoodsSheet from './add-foods-sheet.svelte';

	type Props = {
		/** The recipe to edit; a new recipe starts empty. */
		initialData?: RecipeFormSchema;
		/** The names of the user's other recipes, which this one can't take. */
		takenNames: string[];
		history: HistoryFood<Row<'FoodEntry'>>[];
		formId: string;
		onSubmit: (data: RecipeFormSchema) => Promise<void>;
		submit: Snippet<[{ form: SuperForm<RecipeFormSchema> }]>;
	};
	let { initialData, takenNames, history, formId, onSubmit, submit }: Props = $props();

	// svelte-ignore state_referenced_locally
	const schema = recipeFormSchema(takenNames);
	// svelte-ignore state_referenced_locally
	const form = superForm(
		defaults(initialData ?? { id: crypto.randomUUID(), name: '', ingredients: [] }, zod4(schema)),
		{
			SPA: true,
			dataType: 'json',
			validators: zod4Client(schema),
			resetForm: false,
			onUpdate: async ({ form }) => {
				if (!form.valid) return toast.error(m['errors.formInvalid']());
				await onSubmit(form.data);
			}
		}
	);
	const { form: formData, errors, enhance } = form;

	const ingredients = $derived($formData.ingredients);
	const mix = $derived(combinedPer100g(ingredients));
	const totalKcal = $derived(forQuantity(mix.energyKcal_100g, mix.quantityG));

	/** Each food's part of the calories; one food is the whole recipe, so it has none. */
	function shareOf(ingredient: RecipeIngredientSchema) {
		if (ingredients.length < 2 || totalKcal <= 0) return undefined;
		return forQuantity(ingredient.energyKcal_100g, ingredient.quantityG) / totalKcal;
	}

	/** The food open for editing, by id; empty when none is. */
	let open = $state('');

	/**
	 * Foods list heaviest first. A changed amount reorders the list only once its row closes, so the
	 * row being edited never moves under the user's finger.
	 */
	function setOpen(value: string) {
		open = value;
		if (value === '') $formData.ingredients = ingredients.toSorted(heaviestFirst);
	}

	function add(ingredient: RecipeIngredientSchema) {
		$formData.ingredients = [...ingredients, ingredient].toSorted(heaviestFirst);
	}
	function remove(id: string) {
		$formData.ingredients = ingredients.filter((ingredient) => ingredient.id !== id);
	}
	function change(
		id: string,
		changes: Pick<RecipeIngredientSchema, 'quantityG' | 'preferredUnit'>
	) {
		$formData.ingredients = ingredients.map((ingredient) =>
			ingredient.id === id ? { ...ingredient, ...changes } : ingredient
		);
	}
</script>

<form use:enhance id={formId} class="contents">
	<Card.Root>
		<Card.Content>
			<Form.Field {form} name="name">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>{m['foodDiary.recipes.name']()}</Form.Label>
						<Input
							{...props}
							type="text"
							placeholder={m['foodDiary.recipes.namePlaceholder']()}
							bind:value={$formData.name}
						/>
					{/snippet}
				</Form.Control>
				<Form.FieldErrors />
			</Form.Field>
		</Card.Content>
		{#if ingredients.length > 0}
			<FoodCard
				food={{ ...mix, productName: $formData.name, brands: null }}
				quantityG={mix.quantityG}
			/>
		{/if}
		<Card.Content>
			<AddFoodsSheet {history} {ingredients} onadd={add} onremove={remove} />
		</Card.Content>
	</Card.Root>

	<section class="flex flex-col gap-2">
		<h2 class="flex items-baseline justify-between text-sm font-medium">
			{m['foodDiary.recipes.foods']()}
			{#if ingredients.length > 0}
				<span class="text-xs text-muted-foreground tabular-nums">{ingredients.length}</span>
			{/if}
		</h2>
		{#if ingredients.length === 0}
			<Empty.Root class="border border-dashed">
				<Empty.Header>
					<Empty.Media variant="icon">
						<SaladIcon />
					</Empty.Media>
					<Empty.Title>{m['foodDiary.recipes.noFoods']()}</Empty.Title>
					<Empty.Description>{m['foodDiary.recipes.noFoodsDescription']()}</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<Accordion.Root type="single" class="flex flex-col gap-2" bind:value={() => open, setOpen}>
				{#each ingredients as ingredient, index (ingredient.id)}
					<IngredientRow
						{ingredient}
						share={shareOf(ingredient)}
						invalid={!!$errors.ingredients?.[index]?.quantityG}
						onchange={(changes) => change(ingredient.id, changes)}
						onremove={() => remove(ingredient.id)}
						open={open === ingredient.id}
						ondone={() => setOpen('')}
					/>
				{/each}
			</Accordion.Root>
		{/if}
		{#if $errors.ingredients?._errors}
			<p class="text-sm text-destructive">{$errors.ingredients._errors[0]}</p>
		{/if}
	</section>

	{@render submit({ form })}
</form>
