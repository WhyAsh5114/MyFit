import type { DayBalance } from '#lib/domain/nutrition/calorie-balance.js';

const ON = 'var(--chart-consumed)';
const OFF = 'var(--warning)';

/** The colors of a chart of days, as its scale. */
export const BALANCE_COLORS = [ON, OFF];

/** A day's bar: amber when the day was off target, as on the Diary gauge. */
export const balanceColor = (day: DayBalance | null) =>
	day?.status.kind === 'off-target' ? OFF : ON;
