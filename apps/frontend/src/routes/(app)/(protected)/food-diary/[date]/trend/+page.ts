import { AVERAGE_DAYS } from '#lib/domain/nutrition/calorie-balance.js';
import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
import { everyDay, finishedDays } from '#lib/features/food-diary/calorie-balance/days.js';
import { getCalorieBalanceByRange } from '#lib/features/food-diary/calorie-balance/queries/get-by-range.js';
import type { PageLoad } from './$types';
import { parseTrendDays } from './components/trend-days.js';

export const load: PageLoad = async ({ params, url, depends, parent }) => {
	const count = parseTrendDays(url.searchParams.get('days'));
	const { ownerId } = await parent();
	const { to } = finishedDays(parseSelectedDay(params.date), count);
	// The moving average on the first day shown looks at the 6 days before it.
	const from = to.subtract({ days: count + AVERAGE_DAYS - 2 });
	const balances = await getCalorieBalanceByRange(depends, { userId: ownerId, from, to });
	return { count, lastDay: to.toString(), balances: everyDay(balances, { from, to }) };
};
