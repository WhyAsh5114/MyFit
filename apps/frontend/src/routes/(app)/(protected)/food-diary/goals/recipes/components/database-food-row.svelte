<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import FoodRow from '#lib/components/food/food-row.svelte';
	import { databaseFoodDetail } from '#lib/components/food/food-detail.js';
	import { useNutritionDataById } from '#lib/features/food-diary/nutrition-data/queries/get-by-id.js';
	import type { NutritionSearchResult } from '#lib/features/food-diary/nutrition-data/queries/search.js';
	import { nutritionDataToIngredient } from '#lib/features/food-diary/recipe/model/mapper.js';
	import type { RecipeIngredientSchema } from '#lib/features/food-diary/recipe/model/schema.js';

	type Props = {
		food: NutritionSearchResult;
		label: string;
		selected: boolean;
		onadd: (ingredient: RecipeIngredientSchema) => void;
		onremove: () => void;
	};
	let { food, label, selected, onadd, onremove }: Props = $props();

	// A search result carries only its calories, so the whole food is read when it is added.
	let requested = $state(false);
	const details = useNutritionDataById(() => (requested ? food.id : ''));

	$effect(() => {
		if (!requested || details.isFetching) return;
		if (details.data) onadd(nutritionDataToIngredient(details.data));
		else if (details.isError || details.data === null)
			toast.error(m['foodDiary.foodFetchFailed']());
		else return;
		requested = false;
	});
</script>

<FoodRow
	name={food.productName}
	detail={databaseFoodDetail(food)}
	action={{ label, onclick: () => (selected ? onremove() : (requested = true)) }}
	pending={requested}
	{selected}
/>
