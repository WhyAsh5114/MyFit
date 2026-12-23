import z from 'zod';
import { findFoods } from '../search-foods-tool.js';
import { searchWeb } from '../web-search.js';

export const searchTools = {
	searchFoods: {
		description:
			'Search the Open Food Facts database of packaged foods by name and brand. Returns up to 5 matches with nutrients per 100 g and the serving size. Search with one to three words, the brand and product name as printed on the pack ("monster", "amul gold milk"), never descriptions, synonyms or pack sizes. When no food has every word, the results match only some of them, so check each name and log a match\'s values only when it is the food the user means. Home-cooked dishes are rarely in it.',
		inputSchema: z.object({
			query: z
				.string()
				.min(2)
				.max(120)
				.describe('One to three words: brand and product name, for example "nescafe iced latte".')
		}),
		outputSchema: z.object({
			foods: z.array(
				z.object({
					name: z.string(),
					brands: z.string().nullable(),
					servingSize: z.string().nullable(),
					servingQuantityG: z.number().nullable(),
					per100g: z.record(z.string(), z.number())
				})
			)
		}),
		execute: ({ query }: { query: string }) => findFoods(query)
	},
	webSearch: {
		description:
			"Search the web. Use it for nutrition facts of a specific product, restaurant item or regional variant that searchFoods does not have, preferring the maker's own page. Returns pages with an excerpt of their text.",
		inputSchema: z.object({
			query: z.string().min(2).max(200).describe('What to search for.')
		}),
		outputSchema: z.object({
			results: z.array(z.object({ title: z.string(), url: z.string(), text: z.string() }))
		}),
		execute: ({ query }: { query: string }) => searchWeb(query)
	}
};
