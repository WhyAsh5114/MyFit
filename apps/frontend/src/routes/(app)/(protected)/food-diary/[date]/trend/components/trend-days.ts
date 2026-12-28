/** How many days the trend can show. */
export const TREND_DAYS = [7, 30, 90] as const;
export type TrendDays = (typeof TREND_DAYS)[number];

/** The `?days=` of the trend's URL; 7 when it is missing or not one of them. */
export const parseTrendDays = (value: string | null): TrendDays =>
	TREND_DAYS.find((days) => String(days) === value) ?? 7;
