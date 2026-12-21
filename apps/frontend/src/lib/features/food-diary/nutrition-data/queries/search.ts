import { createInfiniteQuery } from '@tanstack/svelte-query';
import { apiClient } from '#lib/clients/api-client.js';
import { nutritionDataKeys } from '../keys.js';
import { NUTRITION_DATA_SEARCH_PAGINATION_LIMIT } from '@myfit/shared/constants';

export const useSearchNutritionData = (getSearch: () => string) =>
	createInfiniteQuery(() => {
		const search = getSearch();
		return {
			queryKey: nutritionDataKeys.search(search),
			queryFn: async ({ pageParam }) => {
				const res = await apiClient.api['nutrition-data'].$get({
					query: { search, offset: pageParam.toString() }
				});
				if (!res.ok) {
					console.error('Failed to search nutrition data', res);
					throw new Error('Failed to search nutrition data');
				}

				const data = await res.json();
				return data.results;
			},
			initialPageParam: 0,
			getNextPageParam: (data, allPages) => {
				const limit = NUTRITION_DATA_SEARCH_PAGINATION_LIMIT;
				if (data.length < limit) return null;
				return allPages.length * limit;
			},
			enabled: search.trim().length > 0,
			staleTime: 1000 * 60 * 10,
			refetchOnWindowFocus: false,
			refetchOnReconnect: false
		};
	});

/** One food in a page of search results. */
export type NutritionSearchResult = NonNullable<
	ReturnType<typeof useSearchNutritionData>['data']
>['pages'][number][number];
