import { getLocalTimeZone, parseDate, today, type CalendarDate } from '@internationalized/date';
import type { DayBalance } from '#lib/domain/nutrition/calorie-balance.js';
import { isFinishedDay } from '../_common/selected-day.js';

/** The last `count` finished days up to `date`. Today is still in progress, so it ends yesterday. */
export function finishedDays(date: CalendarDate, count: number) {
	const to = isFinishedDay(date) ? date : today(getLocalTimeZone()).subtract({ days: 1 });
	return { from: to.subtract({ days: count - 1 }), to };
}

/** Every day from `from` to `to`, with null for one without food. */
export function everyDay(
	balances: DayBalance[],
	{ from, to }: { from: CalendarDate; to: CalendarDate }
): (DayBalance | null)[] {
	const byDay = new Map(balances.map((balance) => [balance.day, balance]));
	return Array.from(
		{ length: to.compare(from) + 1 },
		(_, days) => byDay.get(from.add({ days }).toString()) ?? null
	);
}

/** The days a calendar of `month` (`YYYY-MM`) can show, with those of the months around it that fill its weeks. */
export function calendarDays(month: string | null) {
	if (!month) return null;
	try {
		const first = parseDate(`${month}-01`);
		return {
			from: first.subtract({ days: 6 }),
			to: first.add({ months: 1 }).add({ days: 5 })
		};
	} catch {
		return null;
	}
}
