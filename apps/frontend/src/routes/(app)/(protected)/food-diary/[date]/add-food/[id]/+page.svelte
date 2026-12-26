<script lang="ts">
	import { page } from '$app/state';
	import Skeleton from '#lib/components/ui/skeleton/skeleton.svelte';
	import { useNutritionDataById } from '#lib/features/food-diary/nutrition-data/queries/get-by-id.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import CircleCheckBigIcon from '@lucide/svelte/icons/circle-check-big';
	import ScanBarcodeIcon from '@lucide/svelte/icons/scan-barcode';
	import SearchIcon from '@lucide/svelte/icons/search';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import PlusCircleIcon from '@lucide/svelte/icons/circle-plus';
	import Button from '#lib/components/ui/button/button.svelte';
	import FoodEntryForm from '../../components/add-edit-entries/food-entry-form.svelte';
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages.js';
	import type { FoodEntryFormSchema } from '#lib/features/food-diary/food-entry/model/schema.js';
	import { useCreateFoodEntry } from '#lib/features/food-diary/food-entry/mutations/create.js';
	import { goto } from '$app/navigation';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { nutritionDataToFoodEntryFormData } from '#lib/features/food-diary/nutrition-data/model/mapper.js';
	import posthog from 'posthog-js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const nutritionDataById = useNutritionDataById(() => page.params.id ?? '');

	const createFoodEntry = useCreateFoodEntry();

	async function handleSubmit(form: FoodEntryFormSchema) {
		const created = await createFoodEntry.mutateAsync({
			data: form,
			userId: data.ownerId
		});
		posthog.capture('food_entry_created', { source: 'search' });
		markRecentChange(created.id);
		await goto(resolve(`food-diary/${page.params.date}`));
	}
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
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<SearchXIcon />
			</Empty.Media>
			<Empty.Title>{m['foodDiary.noFoodFound']()}</Empty.Title>
			<Empty.Description>
				{m['foodDiary.noFoodFoundDescription']()}
			</Empty.Description>
		</Empty.Header>
		<Empty.Content class="grid gap-2">
			<Button href={resolve(`food-diary/${page.params.date}/add-food/scan`)}>
				<ScanBarcodeIcon />{m['foodDiary.scanBarcode']()}
			</Button>

			<Button variant="secondary" href={resolve(`food-diary/${page.params.date}/add-food`)}>
				<SearchIcon />{m['foodDiary.searchForFoods']()}
			</Button>

			<Button variant="outline" href={resolve(`food-diary/${page.params.date}/add-food/manual`)}>
				<PlusCircleIcon />{m['foodDiary.addManually']()}
			</Button>
		</Empty.Content>
	</Empty.Root>
{:else}
	<FoodEntryForm
		initialData={nutritionDataToFoodEntryFormData(
			nutritionDataById.data,
			page.params.date,
			page.url.searchParams.get('meal-id')
		)}
		allowProductEdit={false}
		formId="create-food-entry-form"
		onSubmit={handleSubmit}
		meals={data.meals}
	>
		{#snippet submit()}
			<Button
				type="submit"
				class="mt-auto"
				form="create-food-entry-form"
				disabled={createFoodEntry.isPending}
			>
				{#if createFoodEntry.isPending}
					<Spinner />
				{:else}
					{m['foodDiary.logFood']()}
					<CircleCheckBigIcon />
				{/if}
			</Button>
		{/snippet}
	</FoodEntryForm>
{/if}
