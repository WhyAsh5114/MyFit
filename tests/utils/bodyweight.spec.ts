import { expect, test } from '@playwright/test';
import {
	getMeasurementsSince,
	getTrailingMovingAverage,
	getWeightChange,
	getWeeklyRateOfChange,
	type BodyweightMeasurement
} from '../../src/lib/utils/bodyweight';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function onDay(dayIndex: number, weight: number): BodyweightMeasurement {
	return { date: new Date(Date.UTC(2024, 0, 1) + dayIndex * DAY_IN_MS), weight };
}

test('averages measurements within a trailing 7-day window', () => {
	const measurements = Array.from({ length: 7 }, (_, index) => onDay(index, 70 + index));
	const averages = getTrailingMovingAverage(measurements);

	// The first measurement only has itself in its window.
	expect(averages[0].weight).toBe(70);
	// Day 1 averages days 0 and 1.
	expect(averages[1].weight).toBe(70.5);
	// Day 6 averages all seven measurements (70 to 76).
	expect(averages[6].weight).toBe(73);
	// Dates are preserved.
	expect(averages[6].date).toEqual(measurements[6].date);
});

test('excludes measurements older than the window and supports custom windows', () => {
	const measurements = [onDay(0, 80), onDay(3, 70), onDay(10, 60)];
	const averages = getTrailingMovingAverage(measurements, 4);

	// Day 3's window covers days 0 to 3.
	expect(averages[1].weight).toBe(75);
	// Day 10's window covers days 7 to 10, so only itself.
	expect(averages[2].weight).toBe(60);
});

test('returns null weekly rate without at least two spread-out measurements', () => {
	expect(getWeeklyRateOfChange([])).toBeNull();
	expect(getWeeklyRateOfChange([onDay(0, 80)])).toBeNull();
	// Same timestamp: no measurable trend.
	expect(getWeeklyRateOfChange([onDay(0, 80), onDay(0, 78)])).toBeNull();
});

test('computes the least-squares weekly rate of change', () => {
	// Perfectly linear: -1kg every 7 days.
	expect(getWeeklyRateOfChange([onDay(0, 80), onDay(7, 79), onDay(14, 78)])).toBeCloseTo(-1);
	// +2kg over 10 days: +1.4kg per week.
	expect(getWeeklyRateOfChange([onDay(0, 80), onDay(10, 82)])).toBeCloseTo(1.4);
});

test('computes the total change between the first and last measurement', () => {
	expect(getWeightChange([onDay(0, 82), onDay(14, 80)])).toBe(-2);
	expect(getWeightChange([onDay(0, 80)])).toBeNull();
	expect(getWeightChange([])).toBeNull();
});

test('keeps measurements recorded on or after the given date', () => {
	const measurements = [onDay(0, 82), onDay(5, 81.5), onDay(10, 81)];
	const since = onDay(5, 0).date;

	expect(getMeasurementsSince(measurements, since)).toEqual([measurements[1], measurements[2]]);
	expect(getMeasurementsSince(measurements, onDay(20, 0).date)).toEqual([]);
});
