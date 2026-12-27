import { getLocalTimeZone, parseDate, today, type CalendarDate } from '@internationalized/date';

/** The day a diary route shows; a missing or malformed date falls back to today. */
export function parseSelectedDay(dateParam: string | undefined): CalendarDate {
	if (dateParam) {
		try {
			return parseDate(dateParam);
		} catch (error) {
			console.warn(`Invalid date parameter: ${dateParam}`, error);
		}
	}
	return today(getLocalTimeZone());
}

/** Whether a day is over, so it can be judged. Today is still in progress. */
export const isFinishedDay = (day: CalendarDate) => day.compare(today(getLocalTimeZone())) < 0;
