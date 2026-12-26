import { CALORIES_PER_KILOGRAM } from './constants.js';

/** The most weight a goal can lose or gain, in kg a week. */
export const MAX_KG_PER_WEEK = 2;
const STOPS_PER_KG = 10;

/** The weekly calorie balance for a weight change, in whole kcal. */
export function kgToKcal(kg: number): number {
	return Math.round(kg * CALORIES_PER_KILOGRAM);
}

/** The weight change a weekly calorie balance gives, to 0.01 kg. */
export function kcalToKg(kcal: number): number {
	return Math.round((kcal / CALORIES_PER_KILOGRAM) * 100) / 100;
}

/** Every 0.1 kg from the most loss to the most gain. */
const STOPS = Array.from(
	{ length: 2 * MAX_KG_PER_WEEK * STOPS_PER_KG + 1 },
	(_, i) => (i - MAX_KG_PER_WEEK * STOPS_PER_KG) / STOPS_PER_KG
);

/**
 * The slider's stops. `savedKg` is added when it falls between two of them (goals used to be set in
 * steps of 0.25 kg): the slider moves a value that isn't a stop to the nearest one as it mounts,
 * which would change the goal without the user touching it.
 */
export function weightChangeStops(savedKg: number): number[] {
	return STOPS.includes(savedKg) ? STOPS : [...STOPS, savedKg].sort((a, b) => a - b);
}

/** The next 0.1 kg below or above `kg`, or null at the end of the range. */
export function nextWeightChange(kg: number, direction: 'down' | 'up'): number | null {
	const next =
		direction === 'up' ? STOPS.find((stop) => stop > kg) : STOPS.findLast((stop) => stop < kg);
	return next ?? null;
}
