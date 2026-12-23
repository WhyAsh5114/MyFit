import { m } from '#lib/paraglide/messages.js';
import { nutrientLabel, OPTIONAL_NUTRIENTS } from '#lib/features/food-diary/_common/nutrients.js';
import { whenLabel } from '#lib/features/assistant/tools/_common/local-time.js';
import type { PlannedUpdate } from '#lib/features/assistant/tools/food-entry/update.js';
import { formatAmount, formatNumber } from '#lib/format.js';

/** One changed value on the update card: what it is, what it was, what it becomes. */
export type Change = { label: string; before: string; after: string };

/** The values an edit changes, one row each, so an unchanged value never hides the change. */
export function changesOf({ before, after, changes }: PlannedUpdate): Change[] {
	const rows: (Change | false)[] = [
		before.name !== after.name && {
			label: m['chat.fieldName'](),
			before: before.name,
			after: after.name
		},
		before.quantityG !== after.quantityG && {
			label: m['foodDiary.entryQuantity'](),
			before: `${formatAmount(before.quantityG)} g`,
			after: `${formatAmount(after.quantityG)} g`
		},
		before.kcal !== after.kcal && {
			label: m['chat.fieldCalories'](),
			before: `${formatAmount(before.kcal)} kcal`,
			after: `${formatAmount(after.kcal)} kcal`
		},
		before.eatenAt.getTime() !== after.eatenAt.getTime() && {
			label: m['chat.fieldTime'](),
			before: whenLabel(before.eatenAt),
			after: whenLabel(after.eatenAt)
		},
		...(
			[
				['chat.fieldCarbs', 'carbsG'],
				['chat.fieldFat', 'fatG'],
				['chat.fieldProtein', 'proteinG']
			] as const
		).map(
			([key, field]) =>
				before[field] !== after[field] && {
					label: m[key](),
					before: `${formatAmount(before[field])} g`,
					after: `${formatAmount(after[field])} g`
				}
		),
		...OPTIONAL_NUTRIENTS.map(({ key, unit }) => {
			const [was, now] = [before.extras[key], after.extras[key]];
			const show = (value: number | null) =>
				// Three places: trace nutrients such as selenium are this small.
				value === null ? '—' : `${formatNumber(value, 3)} ${unit}`;
			return was !== now && { label: nutrientLabel(key), before: show(was), after: show(now) };
		}),
		'mealId' in changes && {
			label: m['foodDiary.entryMeal'](),
			before: before.meal ?? m['chat.noMeal'](),
			after: after.meal ?? m['chat.noMeal']()
		}
	];
	return rows.filter((row) => row !== false);
}
