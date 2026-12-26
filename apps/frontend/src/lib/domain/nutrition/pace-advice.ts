import type { Row } from '@myfit/shared/client';
import { weightInKg } from './units.js';
import { kcalToKg } from './weight-change.js';

// The limits come from the guidelines on /docs/pace. Change that page with them.

/** The most of their bodyweight a person should lose in a week, to keep muscle. */
export const LOSS_RATE = 0.01;
/** The CDC's 2 lb a week, rounded up to a whole kg. */
export const MAX_LOSS_KG = 1;
/** Above this many kg a week, gallstones become more likely. */
export const GALLSTONE_KG = 1.5;
/** The most the NHS suggests eating over what you burn, in kcal a day. */
export const MAX_SURPLUS_KCAL = 500;
/** Diets below this are for specialist care. */
export const LOW_GOAL_KCAL = 1200;
/** Diets below this need medical supervision. */
export const VERY_LOW_GOAL_KCAL = 800;

type Bodyweight = Pick<Row<'MacroMetrics'>, 'bodyweight' | 'bodyweightUnit'>;

/** To 0.01 kg, like the weight change it is compared with. */
const limitKg = (body: Bodyweight, direction: 'loss' | 'gain') =>
	direction === 'loss'
		? Math.round(Math.min(MAX_LOSS_KG, weightInKg(body) * LOSS_RATE) * 100) / 100
		: kcalToKg(MAX_SURPLUS_KCAL * 7);

/** The fastest pace usually advised for this body, down to the 0.1 kg the goal is set in. */
export const advisedKgPerWeek = (body: Bodyweight, direction: 'loss' | 'gain') =>
	// Back to whole hundredths first, because 0.29 × 100 is 28.999….
	Math.floor(Math.round(limitKg(body, direction) * 100) / 10) / 10;

export type PaceAdvice =
	| { kind: 'very-low-goal' | 'low-goal' | 'gallstones' }
	| { kind: 'fast'; advisedKg: number };

/**
 * What to tell someone whose weight change is faster than guidelines advise, or null. Only the most
 * serious point, because one is enough to act on.
 */
export function paceAdvice(args: {
	metrics: Bodyweight;
	weeklyCaloricChange: number;
	calorieGoal: number;
}): PaceAdvice | null {
	const { metrics, weeklyCaloricChange, calorieGoal } = args;
	const kg = kcalToKg(weeklyCaloricChange);
	const direction = kg < 0 ? 'loss' : 'gain';

	if (direction === 'loss') {
		if (calorieGoal < VERY_LOW_GOAL_KCAL) return { kind: 'very-low-goal' };
		if (-kg > GALLSTONE_KG) return { kind: 'gallstones' };
		if (calorieGoal < LOW_GOAL_KCAL) return { kind: 'low-goal' };
	}
	return Math.abs(kg) > limitKg(metrics, direction)
		? { kind: 'fast', advisedKg: advisedKgPerWeek(metrics, direction) }
		: null;
}
