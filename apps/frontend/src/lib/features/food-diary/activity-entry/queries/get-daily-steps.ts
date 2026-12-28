import type { CalendarDate } from '@internationalized/date';
import { defineReader, noDepends } from '#lib/data/dependencies.js';
import { localDay } from '../../_common/day-bounds.js';
import { activityEntryKeys } from '../keys.js';
import { getActivityEntriesByRange } from './get-by-range.js';

type Args = { userId: string; from: CalendarDate; to: CalendarDate };

/**
 * The steps the diary saved for every day from `from` to `to`, with null for a day without a count.
 * They come from the entries the app generates, so they are there on devices that can't read Health.
 */
export const getDailySteps = defineReader({
	keys: ({ userId }: Args) => [activityEntryKeys.byUser(userId)],
	read: async (args) => {
		// The key above already covers these.
		const entries = await getActivityEntriesByRange(noDepends, args);
		const byDay = new Map(
			entries
				.filter((entry) => entry.systemGenerated && entry.quantityUnit === 'steps')
				.map((entry) => [localDay(entry.performedAt), entry.quantity])
		);
		return Array.from({ length: args.to.compare(args.from) + 1 }, (_, days) => {
			const day = args.from.add({ days }).toString();
			return { day, steps: byDay.get(day) ?? null };
		});
	}
});
