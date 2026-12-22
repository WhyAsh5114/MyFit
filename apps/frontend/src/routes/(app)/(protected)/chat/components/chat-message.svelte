<script lang="ts">
	import * as Message from '#lib/components/ui/message/index.js';
	import type { MyUIMessage } from '@myfit/api';
	import FilePart from './parts/file.svelte';
	import ReasoningPart from './parts/reasoning.svelte';
	import TextPart from './parts/text.svelte';
	import CreateFoodEntryPart from './parts/tools/create-food-entry.svelte';
	import DeleteFoodEntriesPart from './parts/tools/delete-food-entries/delete-food-entries.svelte';
	import UpdateFoodEntriesPart from './parts/tools/update-food-entries/update-food-entries.svelte';
	import ReadFoodEntriesPart from './parts/tools/read-food-entries.svelte';
	import ReadRecipesPart from './parts/tools/read-recipes.svelte';
	import LogRecipePart from './parts/tools/log-recipe/log-recipe.svelte';
	import CreateRecipePart from './parts/tools/create-recipe.svelte';
	import UpdateRecipePart from './parts/tools/update-recipe/update-recipe.svelte';
	import DeleteRecipesPart from './parts/tools/delete-recipes/delete-recipes.svelte';
	import RequireClarificationPart from './parts/tools/require-clarification.svelte';
	import SearchFoodsPart from './parts/tools/search-foods.svelte';
	import WebSearchPart from './parts/tools/web-search.svelte';
	import { reuseUnchanged } from '#lib/features/assistant/chat/stable-parts.js';

	let { message, active }: { message: MyUIMessage; active: boolean } = $props();

	const isUser = $derived(message.role === 'user');

	// Only the parts that changed re-render as the reply streams in (see `reuseUnchanged`). `shown`
	// holds the parts as last rendered, which the next copy of the message is compared against.
	const shown: { parts: MyUIMessage['parts'] } = { parts: [] };
	const parts = $derived((shown.parts = reuseUnchanged(shown.parts, message.parts)));
</script>

<Message.Root align={isUser ? 'end' : 'start'}>
	<Message.Content>
		{#each parts as part, index (index)}
			{#if part.type === 'text'}
				<TextPart {part} role={message.role} />
			{:else if part.type === 'file'}
				<FilePart {part} />
			{:else if part.type === 'reasoning'}
				<ReasoningPart {part} />
			{:else if part.type === 'tool-requireClarification'}
				<RequireClarificationPart {part} {active} />
			{:else if part.type === 'tool-createFoodEntry'}
				<CreateFoodEntryPart {part} {active} />
			{:else if part.type === 'tool-readFoodEntries'}
				<ReadFoodEntriesPart {part} />
			{:else if part.type === 'tool-deleteFoodEntries'}
				<DeleteFoodEntriesPart {part} {active} />
			{:else if part.type === 'tool-updateFoodEntries'}
				<UpdateFoodEntriesPart {part} {active} />
			{:else if part.type === 'tool-readRecipes'}
				<ReadRecipesPart {part} />
			{:else if part.type === 'tool-logRecipe'}
				<LogRecipePart {part} {active} />
			{:else if part.type === 'tool-createRecipe'}
				<CreateRecipePart {part} {active} />
			{:else if part.type === 'tool-updateRecipe'}
				<UpdateRecipePart {part} {active} />
			{:else if part.type === 'tool-deleteRecipes'}
				<DeleteRecipesPart {part} {active} />
			{:else if part.type === 'tool-searchFoods'}
				<SearchFoodsPart {part} />
			{:else if part.type === 'tool-webSearch'}
				<WebSearchPart {part} />
			{/if}
		{/each}
	</Message.Content>
</Message.Root>
