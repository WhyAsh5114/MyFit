import type { MyUITools } from '@myfit/api';
import { getStaticToolName } from 'ai';
import type { Component } from 'svelte';
import CreateFoodEntry from './food-entry/create.svelte';
import DeleteFoodEntries from './food-entry/delete/delete.svelte';
import UpdateFoodEntries from './food-entry/update/update.svelte';
import ReadFoodEntries from './food-entry/read.svelte';
import CreateActivityEntry from './activity-entry/create.svelte';
import DeleteActivityEntries from './activity-entry/delete/delete.svelte';
import UpdateActivityEntries from './activity-entry/update/update.svelte';
import ReadActivityEntries from './activity-entry/read.svelte';
import ReadRecipes from './recipe/read.svelte';
import LogRecipe from './recipe/log/log.svelte';
import CreateRecipe from './recipe/create.svelte';
import UpdateRecipe from './recipe/update/update.svelte';
import DeleteRecipes from './recipe/delete/delete.svelte';
import RequireClarification from './require-clarification.svelte';
import SearchFoods from './search-foods.svelte';
import WebSearch from './web-search.svelte';
import type { ToolPart } from './tool-part.js';

type CardProps<K extends keyof MyUITools> = {
	part: ToolPart<K>;
	/** The user can still answer: no message follows this one. */
	active: boolean;
};

/** What the chat shows for each tool. */
const toolCards: { [K in keyof MyUITools]: Component<CardProps<K>> } = {
	requireClarification: RequireClarification,
	createFoodEntry: CreateFoodEntry,
	readFoodEntries: ReadFoodEntries,
	deleteFoodEntries: DeleteFoodEntries,
	updateFoodEntries: UpdateFoodEntries,
	createActivityEntry: CreateActivityEntry,
	readActivityEntries: ReadActivityEntries,
	deleteActivityEntries: DeleteActivityEntries,
	updateActivityEntries: UpdateActivityEntries,
	readRecipes: ReadRecipes,
	logRecipe: LogRecipe,
	createRecipe: CreateRecipe,
	updateRecipe: UpdateRecipe,
	deleteRecipes: DeleteRecipes,
	searchFoods: SearchFoods,
	webSearch: WebSearch
};

/** The card for a part, or `undefined` for a tool a newer version of the app saved. */
export const cardFor = (part: ToolPart) =>
	// TypeScript can't tie the card found by a part's name to that part's own type.
	toolCards[getStaticToolName<MyUITools>(part)] as
		Component<CardProps<keyof MyUITools>> | undefined;
