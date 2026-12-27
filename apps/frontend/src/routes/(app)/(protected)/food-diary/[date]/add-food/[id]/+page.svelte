<script lang="ts">
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import Skeleton from '#lib/components/ui/skeleton/skeleton.svelte';
	import { nutritionDataToFoodEntryFormData } from '#lib/features/food-diary/nutrition-data/model/mapper.js';
	import { useNutritionDataById } from '#lib/features/food-diary/nutrition-data/queries/get-by-id.js';
	import { m } from '#lib/paraglide/messages.js';
	import FoodNotFound from '../../components/add-edit-entries/food-not-found.svelte';
	import LogFoodForm from '../../components/add-edit-entries/log-food-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const nutritionDataById = useNutritionDataById(() => page.params.id ?? '');
</script>

{#if nutritionDataById.isError}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<SearchXIcon />
			</Empty.Media>
			<Empty.Title>{m['foodDiary.foodFetchFailed']()}</Empty.Title>
			<Empty.Description>{m['foodDiary.fetchFailedDescription']()}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button onclick={() => nutritionDataById.refetch()}>{m['common.retry']()}</Button>
		</Empty.Content>
	</Empty.Root>
{:else if nutritionDataById.data === undefined}
	<Skeleton class="h-108 w-full" />
	<Skeleton class="mt-auto h-9 w-full" />
{:else if nutritionDataById.data === null}
	<FoodNotFound />
{:else}
	<LogFoodForm
		source="search"
		userId={data.ownerId}
		meals={data.meals}
		initialData={nutritionDataToFoodEntryFormData(
			nutritionDataById.data,
			page.params.date,
			page.url.searchParams.get('meal-id')
		)}
		allowProductEdit={false}
	/>
{/if}
