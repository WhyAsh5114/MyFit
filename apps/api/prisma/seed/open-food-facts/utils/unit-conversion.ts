/**
 * Unit conversion for the Open Food Facts export.
 *
 * The export normalises every mass nutrient's `*_100g` value to grams, whatever unit
 * the label used (a calcium of 120 mg is exported as `0.12`). Our columns name their
 * unit (`calciumMg_100g`, `vitaminB12Mcg_100g`, `vitaminDIU_100g`), so each value is
 * scaled from grams to that unit.
 */

const MG_PER_G = 1_000;
const MCG_PER_G = 1_000_000;
/** 1 mcg retinol = 3.33 IU of vitamin A. */
const VITAMIN_A_IU_PER_G = 3.33 * MCG_PER_G;
/** 1 mcg = 40 IU of vitamin D. */
const VITAMIN_D_IU_PER_G = 40 * MCG_PER_G;

/** Convert a gram value to milligrams. */
export const gToMg = (g: number | null): number | null => scale(g, MG_PER_G);
/** Convert a gram value to micrograms. */
export const gToMcg = (g: number | null): number | null => scale(g, MCG_PER_G);
/** Convert a gram value of vitamin A (as retinol) to IU. */
export const vitaminAGToIU = (g: number | null): number | null => scale(g, VITAMIN_A_IU_PER_G);
/** Convert a gram value of vitamin D to IU. */
export const vitaminDGToIU = (g: number | null): number | null => scale(g, VITAMIN_D_IU_PER_G);

/** Multiply, rounding away float noise such as 0.11 * 1000 = 110.00000000000001. */
function scale(value: number | null, factor: number): number | null {
	if (value === null) return null;
	return parseFloat((value * factor).toPrecision(12));
}

/**
 * Calculate unsaturated fat if not provided
 */
export function calculateUnsaturatedFat(
	totalFat: number | null,
	saturatedFat: number | null
): number | null {
	if (totalFat !== null && saturatedFat !== null && totalFat >= saturatedFat) {
		return parseFloat((totalFat - saturatedFat).toFixed(2));
	}
	return null;
}
