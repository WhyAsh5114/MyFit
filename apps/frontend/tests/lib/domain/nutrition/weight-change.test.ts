import { describe, expect, it } from 'vitest';
import { goalDirection } from '#lib/domain/nutrition/status.js';
import {
	kcalToKg,
	kgToKcal,
	nextWeightChange,
	weightChangeStops
} from '#lib/domain/nutrition/weight-change.js';

describe('weightChangeStops', () => {
	it('runs from -2 to 2 kg in steps of 0.1', () => {
		const stops = weightChangeStops(0);
		expect(stops).toHaveLength(41);
		expect(stops[0]).toBe(-2);
		expect(stops[17]).toBe(-0.3);
		expect(stops[20]).toBe(0);
		expect(stops[40]).toBe(2);
	});

	it('keeps a saved value that is between two steps, in order', () => {
		const stops = weightChangeStops(-0.25);
		expect(stops).toHaveLength(42);
		expect(stops.slice(17, 20)).toEqual([-0.3, -0.25, -0.2]);
	});
});

describe('nextWeightChange', () => {
	it.each([
		[0, 'down', -0.1],
		[-0.3, 'up', -0.2],
		[-0.25, 'down', -0.3],
		[-0.25, 'up', -0.2],
		[1.9, 'up', 2]
	] as const)('moves %s %s to %s', (kg, direction, expected) => {
		expect(nextWeightChange(kg, direction)).toBe(expected);
	});

	it('stops at the ends', () => {
		expect(nextWeightChange(-2, 'down')).toBeNull();
		expect(nextWeightChange(2, 'up')).toBeNull();
	});
});

describe('converting to the weekly calorie balance', () => {
	it('stores whole calories and reads the same weight back', () => {
		expect(kgToKcal(0.1)).toBe(770);
		expect(kgToKcal(-0.7)).toBe(-5390);
		expect(kcalToKg(-5390)).toBe(-0.7);
		expect(kcalToKg(-1925)).toBe(-0.25);
	});

	it('counts 0.1 kg a week as maintaining and 0.2 kg as a cut or a bulk', () => {
		expect(goalDirection(kgToKcal(-0.1))).toBe('maintain');
		expect(goalDirection(kgToKcal(0.1))).toBe('maintain');
		expect(goalDirection(kgToKcal(-0.2))).toBe('cut');
		expect(goalDirection(kgToKcal(0.2))).toBe('bulk');
	});
});
