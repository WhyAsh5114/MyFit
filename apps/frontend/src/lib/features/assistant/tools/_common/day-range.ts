import { getLocalTimeZone, parseDate, type CalendarDate } from '@internationalized/date';
import { formatDate } from '#lib/format.js';

/** The most days one read covers, so a question about "everything" can't pull the whole diary. */
const MAX_DAYS = 31;

type Input = { from: string; to?: string };

/** Every day a read asks for, in order. Throws a message the model can act on when it is invalid. */
export function daysToRead({ from: fromInput, to: toInput }: Input): CalendarDate[] {
	if (!fromInput) throw new Error('A first day is required.');
	const from = parseDate(fromInput);
	const count = parseDate(toInput ?? fromInput).compare(from) + 1;
	if (count < 1) throw new Error('The last day is before the first.');
	if (count > MAX_DAYS) throw new Error(`Ask for at most ${MAX_DAYS} days at a time.`);
	return Array.from({ length: count }, (_, days) => from.add({ days }));
}

/** The days that were asked for, as "Oct 28 – Oct 31", or one day. Empty when they are invalid. */
export function dayRangeLabel({ from, to }: Partial<Input>): string {
	if (!from) return '';
	try {
		const timezone = getLocalTimeZone();
		const start = formatDate(parseDate(from).toDate(timezone), 'short');
		if (!to || to === from) return start;
		return `${start} – ${formatDate(parseDate(to).toDate(timezone), 'short')}`;
	} catch {
		return '';
	}
}
