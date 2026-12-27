/** How far − and + move the portions when logging a recipe. It is also the fewest they go to. */
export const PORTION_STEP = 0.5;

/** The portions after one tap on − or +, which also lands an amount like 0.7 on a whole step. */
export const stepPortions = (portions: number, direction: 1 | -1) =>
	Math.max(PORTION_STEP, Math.round(portions / PORTION_STEP + direction) * PORTION_STEP);
