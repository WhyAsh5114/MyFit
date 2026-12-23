import { describe, expect, it } from 'vitest';
import { parseLocalDateTime } from '#lib/features/assistant/tools/_common/local-time.js';

describe('parseLocalDateTime', () => {
	it('reads the local wall-clock time the model gives', () => {
		const date = parseLocalDateTime('2026-11-10T20:15')!;
		expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 10, 10]);
		expect([date.getHours(), date.getMinutes()]).toEqual([20, 15]);
	});

	it('is null for a missing or invalid value, which means "now"', () => {
		expect(parseLocalDateTime(undefined)).toBeNull();
		expect(parseLocalDateTime(null)).toBeNull();
		expect(parseLocalDateTime('yesterday')).toBeNull();
	});
});
