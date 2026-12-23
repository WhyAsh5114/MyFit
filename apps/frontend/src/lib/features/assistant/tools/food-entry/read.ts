import { parseDate } from '@internationalized/date';
import type { MyUITools } from '@myfit/api';
import { noDepends } from '#lib/data/dependencies.js';
import { macrosFor } from '#lib/domain/nutrition/portion.js';
import { getFoodEntriesByRange } from '#lib/features/food-diary/food-entry/queries/get-by-range.js';
import { localDay } from '#lib/features/food-diary/_common/day-bounds.js';
import { localTime } from '../_common/local-time.js';
import { extraNutrients, round, sumNutrients } from '../_common/nutrients.js';

type Input = MyUITools['readFoodEntries']['input'];
type Output = MyUITools['readFoodEntries']['output'];

/** The most days one read covers, so a question about "everything" can't pull the whole diary. */
const MAX_DAYS = 31;

/**
 * Answers the model's `readFoodEntries` call from the entries on this device, with each entry's
 * nutrients scaled to what was eaten and a total per day. Days with nothing logged are listed
 * empty, so the model can tell "none logged" from "not asked". With `detail: 'full'` each entry and
 * day also carries every optional nutrient that has a value (micronutrients, fiber, fat types...). Throws a message the model can act
 * on when the range is invalid.
 */
export async function readFoodEntries(
	userId: string,
	{ from: fromInput, to: toInput, detail }: Input
): Promise<Output> {
	if (!fromInput) throw new Error('A first day is required.');
	const from = parseDate(fromInput);
	const to = parseDate(toInput ?? fromInput);
	const days = to.compare(from) + 1;
	if (days < 1) throw new Error('The last day is before the first.');
	if (days > MAX_DAYS) throw new Error(`Ask for at most ${MAX_DAYS} days at a time.`);

	const entries = await getFoodEntriesByRange(noDepends, { userId, from, to });

	const byDay = new Map<string, Output['days'][number]['entries']>();
	for (let offset = 0; offset < days; offset++)
		byDay.set(from.add({ days: offset }).toString(), []);

	for (const entry of entries) {
		const macros = macrosFor(entry, entry.quantityG);
		byDay.get(localDay(entry.eatenAt))?.push({
			id: entry.id,
			time: localTime(entry.eatenAt),
			name: entry.productName,
			quantityG: round(entry.quantityG),
			meal: entry.meal?.name ?? null,
			kcal: round(macros.kcal),
			carbsG: round(macros.carbsG),
			fatG: round(macros.fatG),
			proteinG: round(macros.proteinG),
			...(detail === 'full' && { nutrients: extraNutrients(entry, entry.quantityG) })
		});
	}

	return {
		days: [...byDay].map(([date, dayEntries]) => ({
			date,
			entries: dayEntries,
			totals: {
				kcal: round(dayEntries.reduce((sum, e) => sum + e.kcal, 0)),
				carbsG: round(dayEntries.reduce((sum, e) => sum + e.carbsG, 0)),
				fatG: round(dayEntries.reduce((sum, e) => sum + e.fatG, 0)),
				proteinG: round(dayEntries.reduce((sum, e) => sum + e.proteinG, 0)),
				...(detail === 'full' && {
					nutrients: sumNutrients(dayEntries.map((e) => e.nutrients ?? {}))
				})
			}
		}))
	};
}
