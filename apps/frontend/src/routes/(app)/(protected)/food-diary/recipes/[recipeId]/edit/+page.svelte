<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { toast } from 'svelte-sonner';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import SaveIcon from '@lucide/svelte/icons/save';
	import SearchXIcon from '@lucide/svelte/icons/search-x';
	import TrashIcon from '@lucide/svelte/icons/trash';
	import posthog from 'posthog-js';
	import { m } from '#lib/paraglide/messages.js';
	import { markRecentChange } from '#lib/features/food-diary/_common/recent-change.svelte.js';
	import { useSaveRecipe } from '#lib/features/food-diary/recipe/mutations/save.js';
	import { useDeleteRecipe } from '#lib/features/food-diary/recipe/mutations/delete.js';
	import { useRestoreRecipe } from '#lib/features/food-diary/recipe/mutations/restore.js';
	import {
		recipeIngredientSchema,
		type RecipeFormSchema
	} from '#lib/features/food-diary/recipe/model/schema.js';
	import RecipeForm from '../../components/recipe-form.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** All recipes, with the day and meal the user is adding to. */
	const recipesHref = $derived(resolve(`food-diary/recipes?${page.url.searchParams.toString()}`));

	const saveRecipe = useSaveRecipe();
	const deleteRecipe = useDeleteRecipe();
	const restoreRecipe = useRestoreRecipe();

	/** The stored recipe as form values; parsing drops each food's link to the recipe. */
	const toForm = (recipe: NonNullable<typeof data.recipe>): RecipeFormSchema => ({
		id: recipe.id,
		name: recipe.name,
		ingredients: recipe.ingredients.map((ingredient) => recipeIngredientSchema.parse(ingredient))
	});

	async function handleSubmit(recipe: RecipeFormSchema) {
		await saveRecipe.mutateAsync({ recipe, userId: data.ownerId });
		posthog.capture('recipe_updated', { food_count: recipe.ingredients.length });
		markRecentChange(recipe.id);
		await goto(recipesHref);
	}

	/** Puts the recipe back, with the same id and its logged entries, and highlights it. */
	async function undoDelete({
		loggedEntryIds,
		...recipe
	}: NonNullable<typeof data.recipe> & { loggedEntryIds: string[] }) {
		await restoreRecipe.mutateAsync({
			recipe: toForm(recipe),
			loggedEntryIds,
			userId: recipe.userId
		});
		posthog.capture('recipe_restored');
		markRecentChange(recipe.id);
	}

	async function handleDelete() {
		const id = page.params.recipeId;
		if (!id) return;
		const deleted = await deleteRecipe.mutateAsync({ id, userId: data.ownerId });
		posthog.capture('recipe_deleted');
		if (deleted) {
			toast(m['foodDiary.recipes.deleted'](), {
				duration: 6000,
				action: { label: m['common.undo'](), onClick: () => void undoDelete(deleted) }
			});
		}
		await goto(recipesHref);
	}
</script>

{#if !data.recipe}
	<Empty.Root>
		<Empty.Header>
			<Empty.Media variant="icon">
				<SearchXIcon />
			</Empty.Media>
			<Empty.Title>{m['foodDiary.recipes.notFound']()}</Empty.Title>
			<Empty.Description>{m['foodDiary.recipes.notFoundDescription']()}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button variant="secondary" href={recipesHref}>
				{m['foodDiary.recipesTitle']()}
			</Button>
		</Empty.Content>
	</Empty.Root>
{:else}
	<RecipeForm
		initialData={toForm(data.recipe)}
		takenNames={data.takenNames}
		history={data.history}
		formId="edit-recipe-form"
		onSubmit={handleSubmit}
	>
		{#snippet submit()}
			<div class="mt-auto grid grid-cols-2 gap-2">
				<Button
					type="button"
					variant="destructive"
					disabled={deleteRecipe.isPending}
					onclick={handleDelete}
				>
					{#if deleteRecipe.isPending}
						<Spinner />
					{:else}
						<TrashIcon />
						{m['foodDiary.recipes.delete']()}
					{/if}
				</Button>
				<Button type="submit" form="edit-recipe-form" disabled={saveRecipe.isPending}>
					{#if saveRecipe.isPending}
						<Spinner />
					{:else}
						{m['foodDiary.recipes.save']()}
						<SaveIcon />
					{/if}
				</Button>
			</div>
		{/snippet}
	</RecipeForm>
{/if}
