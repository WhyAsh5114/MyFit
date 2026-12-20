import { describe, expect, it } from 'vitest';
import { formatAmount } from '#lib/format.js';

describe('formatAmount', () => {
	it('keeps one decimal below 10', () => {
		expect(formatAmount(0.5)).toBe('0.5');
		expect(formatAmount(2.44)).toBe('2.4');
		expect(formatAmount(3)).toBe('3');
	});

	it('rounds to whole numbers from 10, with thousands separators', () => {
		expect(formatAmount(10.4)).toBe('10');
		expect(formatAmount(2500)).toBe('2,500');
	});
});
