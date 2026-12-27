import { foldText } from '#lib/domain/food-history/rank.js';

/** Orders recipes by name. */
export const byName = (a: { name: string }, b: { name: string }) =>
	foldText(a.name).localeCompare(foldText(b.name));
