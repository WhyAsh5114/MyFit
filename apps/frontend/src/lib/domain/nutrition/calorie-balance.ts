import { calorieStatus, goalDirection, type NutritionStatus } from './status.js';

/** What one diary day with food in it ate and was allowed. */
export type DayBalance = {
	/** `YYYY-MM-DD`. */
	day: string;
	/** Only finished days count towards an average. */
	finished: boolean;
	eaten: number;
	/** The day's own calorie goal; null before the body metrics it needs were set. */
	goal: number | null;
	/** The estimate of all the calories the day burned; null without a goal. */
	burned: number | null;
	weeklyCaloricChange: number;
	status: NutritionStatus;
};

export type AverageBalance = {
	/** How many days the average is over. */
	days: number;
	eaten: number;
	goal: number | null;
	burned: number | null;
	/** The weekly calorie balance the latest of the days aimed for. */
	weeklyCaloricChange: number;
	/** Neutral without a goal, or with too few days to say. */
	status: NutritionStatus;
};

/** The days of the average the diary shows. */
export const AVERAGE_DAYS = 7;
/** Of 7 days, how many need food logged before their average is judged. */
export const MIN_JUDGED_DAYS = 4;

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * The average day of a stretch of diary days, oldest first, with null for a day without food. Those
 * days are left out, not counted as zero, and so is a day in progress. When some days had a goal,
 * the ones before it was set are left out too, so eaten and goal cover the same days. Null with
 * nothing to average.
 */
export function averageBalance(days: (DayBalance | null)[]): AverageBalance | null {
	const finished = days.filter((day) => day !== null && day.finished) as DayBalance[];
	const latest = finished.at(-1);
	if (!latest) return null;

	const withGoal = finished.flatMap((day) =>
		day.goal !== null && day.burned !== null ? [{ ...day, goal: day.goal, burned: day.burned }] : []
	);
	const lastWithGoal = withGoal.at(-1);
	if (!lastWithGoal) {
		return {
			days: finished.length,
			eaten: mean(finished.map((day) => day.eaten)),
			goal: null,
			burned: null,
			weeklyCaloricChange: latest.weeklyCaloricChange,
			status: { kind: 'neutral' }
		};
	}

	const { weeklyCaloricChange } = lastWithGoal;
	const eaten = mean(withGoal.map((day) => day.eaten));
	const goal = mean(withGoal.map((day) => day.goal));
	const enough = withGoal.length >= (days.length * MIN_JUDGED_DAYS) / AVERAGE_DAYS;
	return {
		days: withGoal.length,
		eaten,
		goal,
		burned: mean(withGoal.map((day) => day.burned)),
		weeklyCaloricChange,
		status: enough
			? calorieStatus({
					consumed: eaten,
					target: goal,
					goal: goalDirection(weeklyCaloricChange),
					finished: true
				})
			: { kind: 'neutral' }
	};
}

/**
 * The 7-day average on each of the last `count` days of `days`. A day whose 7 days hold too few
 * logged ones is null, because the line would follow single days there.
 */
export function movingAverage(
	days: (DayBalance | null)[],
	count: number
): (AverageBalance | null)[] {
	return Array.from({ length: count }, (_, i) => {
		const end = days.length - count + i + 1;
		const average = averageBalance(days.slice(Math.max(0, end - AVERAGE_DAYS), end));
		return average && average.days >= MIN_JUDGED_DAYS ? average : null;
	});
}
