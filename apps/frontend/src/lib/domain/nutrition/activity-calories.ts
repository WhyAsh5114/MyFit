type CalculateActivityCaloriesArgs = {
	bodyweight: number;
	bodyweightUnit: 'kg' | 'lb';
	height: number;
	heightUnit: 'cm' | 'in';
	stepCount: number;
};

/**
 * What walking costs on top of resting, per kg of bodyweight and km. The BMR already covers resting
 * for the whole day, so a gross figure (a plain MET value) would count that time twice. It is the
 * 2.4 J/kg/m average for young adults in https://doi.org/10.1038/s41598-019-45602-4.
 */
export const NET_WALKING_KCAL_PER_KG_KM = 0.57;

/** Calories burned by walking, not counting what the body burns at rest in that time. */
export function calculateActivityCalories(data: CalculateActivityCaloriesArgs) {
	const { bodyweight, bodyweightUnit, height, heightUnit, stepCount } = data;

	if (stepCount <= 0) return 0;

	// Convert bodyweight to kg if needed
	const bodyweightInKg = bodyweightUnit === 'kg' ? bodyweight : bodyweight * 0.453592; // lb to kg conversion

	// Convert height to cm if needed
	const heightInCm = heightUnit === 'cm' ? height : height * 2.54; // inches to cm conversion

	// Calculate stride length based on height (rough estimation)
	// Formula: stride length (cm) = height (cm) * 0.43
	const strideLengthCm = heightInCm * 0.43;

	// Calculate distance in km
	const distanceKm = (stepCount * strideLengthCm) / 100000; // cm to km

	const calories = NET_WALKING_KCAL_PER_KG_KM * bodyweightInKg * distanceKm;

	// Return rounded calories (minimum 1 calorie for any steps > 0)
	return Math.max(1, Math.round(calories));
}
