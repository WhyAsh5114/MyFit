<script lang="ts">
	import MacroMealsForm from './components/macro-meals-form.svelte';
	import { useSaveMeals } from '#lib/features/food-diary/meals/mutations/save.js';
	import { m } from '#lib/paraglide/messages.js';
	import SaveIcon from '@lucide/svelte/icons/save';
	import type { MealsFormSchema } from '#lib/features/food-diary/meals/schema.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const saveMeals = useSaveMeals();

	async function handleSubmit(form: MealsFormSchema) {
		await saveMeals.mutateAsync({ meals: form.meals, userId: data.ownerId });
		await goto(resolve(`food-diary/${data.date}`));
	}
</script>

<MacroMealsForm initialData={data.meals} onSubmit={handleSubmit}>
	{#snippet submit()}
		<Button class="mt-auto w-full" type="submit" disabled={saveMeals.isPending}>
			{#if saveMeals.isPending}
				<Spinner />
			{:else}
				{m['foodDiary.metrics.save']()}
				<SaveIcon />
			{/if}
		</Button>
	{/snippet}
</MacroMealsForm>
