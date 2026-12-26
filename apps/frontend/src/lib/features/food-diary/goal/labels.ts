import type { Row } from '@myfit/shared/client';
import { kcalToKg } from '#lib/domain/nutrition/weight-change.js';
import { formatNumber } from '#lib/format.js';
import { m } from '#lib/paraglide/messages.js';
import type { Goal } from './schema.js';

type ActivityType = Row<'ActivityPreferences'>['adjustmentType'];
type Metrics = Pick<
	Row<'MacroMetrics'>,
	'bodyweight' | 'bodyweightUnit' | 'height' | 'heightUnit' | 'age'
>;

/** What an amount adds to the calorie goal, with its sign: `+200 kcal`, `−330 kcal`. */
export function formatSignedKcal(value: number) {
	const rounded = Math.round(value);
	if (rounded === 0) return `${formatNumber(0)}${m['foodDiary.kcalUnit']()}`;
	const kcal = formatNumber(Math.abs(value));
	return rounded > 0
		? m['foodDiary.goalBreakdown.plusKcal']({ kcal })
		: m['foodDiary.goalBreakdown.minusKcal']({ kcal });
}

/** `80 kg · 180 cm` */
export const bodySizeLabel = (metrics: Omit<Metrics, 'age'>) =>
	`${formatNumber(metrics.bodyweight, 2)} ${metrics.bodyweightUnit} · ${formatNumber(metrics.height, 2)} ${metrics.heightUnit}`;

/** `80 kg · 180 cm · 30`. The age has no unit, so the line stays clear of the kcal beside it. */
export const bodyLabel = (metrics: Metrics) =>
	`${bodySizeLabel(metrics)} · ${formatNumber(metrics.age)}`;

/** Each way activity can count, in the order the Activity page lists them. */
export const ACTIVITY_LABELS = {
	Manual: m['foodDiary.activityGoal.manual'],
	Static: m['foodDiary.activityGoal.static'],
	Dynamic: m['foodDiary.activityGoal.dynamic']
} satisfies Record<ActivityType, () => string>;

/** The two the BMR formula has. */
export const GENDER_LABELS = [
	{ value: 'Male', label: m['foodDiary.metrics.male'] },
	{ value: 'Female', label: m['foodDiary.metrics.female'] }
] as const;

/** `−0.3 kg a week` for a weekly calorie balance. */
export function weightChangeLabel(weeklyKcal: number) {
	const kg = kcalToKg(weeklyKcal);
	if (kg === 0) return m['foodDiary.goalBreakdown.maintain']();
	const amount = formatNumber(Math.abs(kg), 2);
	return m['foodDiary.goalBreakdown.weeklyWeightGoal']({
		kg: kg > 0 ? `+${amount}` : `−${amount}`
	});
}

/** `C 30% · F 30% · P 40%`, without the macros that have no target. */
export function macrosLabel({ quantifier, carbsG, fatG, proteinG }: Goal['macros']) {
	const unit = quantifier === 'Percentage' ? '%' : ' g';
	const amounts = { C: carbsG, F: fatG, P: proteinG };
	return Object.entries(amounts)
		.flatMap(([letter, amount]) =>
			amount === null ? [] : [`${letter} ${formatNumber(amount, 1)}${unit}`]
		)
		.join(' · ');
}
