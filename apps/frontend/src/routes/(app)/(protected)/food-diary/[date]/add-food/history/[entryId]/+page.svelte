<script lang="ts">
	import { page } from '$app/state';
	import { foodEntryToRepeatFormData } from '#lib/features/food-diary/food-entry/model/mapper.js';
	import FoodNotFound from '../../../components/add-edit-entries/food-not-found.svelte';
	import LogFoodForm from '../../../components/add-edit-entries/log-food-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#if data.foodEntry === null}
	<FoodNotFound />
{:else}
	<LogFoodForm
		source="history"
		userId={data.ownerId}
		meals={data.meals}
		initialData={foodEntryToRepeatFormData(
			data.foodEntry,
			page.params.date,
			page.url.searchParams.get('meal-id')
		)}
		allowProductEdit={false}
	/>
{/if}
