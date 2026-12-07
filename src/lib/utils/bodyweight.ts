export type BodyweightMeasurement = {
	date: Date;
	weight: number;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/**
 * Computes a trailing moving average for each measurement: the average of all
 * measurements recorded within the trailing window (the measurement's own day
 * included, going back windowDays - 1 days).
 *
 * Expects measurements sorted by date ascending. Returns an array of the same
 * length; every measurement has at least itself in its window, so no nulls.
 */
export function getTrailingMovingAverage(
	measurements: BodyweightMeasurement[],
	windowDays = 7
): BodyweightMeasurement[] {
	if (windowDays < 1) windowDays = 1;

	return measurements.map((measurement, index) => {
		const windowStart = measurement.date.getTime() - (windowDays - 1) * DAY_IN_MS;
		let sum = 0;
		let count = 0;
		for (let i = index; i >= 0; i--) {
			if (measurements[i].date.getTime() < windowStart) break;
			sum += measurements[i].weight;
			count++;
		}
		return { date: measurement.date, weight: sum / count };
	});
}

/**
 * Least-squares linear trend of the measurements, expressed as the average
 * weight change per week. Returns null when there are fewer than two
 * measurements or when every measurement shares the same timestamp (no
 * measurable trend).
 */
export function getWeeklyRateOfChange(measurements: BodyweightMeasurement[]): number | null {
	const count = measurements.length;
	if (count < 2) return null;

	const firstTimestamp = measurements[0].date.getTime();
	let sumTime = 0;
	let sumWeight = 0;
	let sumTimeWeight = 0;
	let sumTimeSquared = 0;

	for (const measurement of measurements) {
		const time = (measurement.date.getTime() - firstTimestamp) / DAY_IN_MS;
		sumTime += time;
		sumWeight += measurement.weight;
		sumTimeWeight += time * measurement.weight;
		sumTimeSquared += time * time;
	}

	const denominator = count * sumTimeSquared - sumTime * sumTime;
	if (denominator === 0) return null;

	const slopePerDay = (count * sumTimeWeight - sumTime * sumWeight) / denominator;
	return slopePerDay * 7;
}

/**
 * Total weight change between the first and last measurement. Returns null
 * when there are fewer than two measurements.
 */
export function getWeightChange(measurements: BodyweightMeasurement[]): number | null {
	if (measurements.length < 2) return null;
	return measurements[measurements.length - 1].weight - measurements[0].weight;
}

/** Keeps only the measurements recorded on or after the given date. */
export function getMeasurementsSince(measurements: BodyweightMeasurement[], since: Date): BodyweightMeasurement[] {
	return measurements.filter((measurement) => measurement.date >= since);
}
