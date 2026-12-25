type CalculateBMRArgs = {
	bodyweight: number;
	bodyweightUnit: 'kg' | 'lb';
	height: number;
	heightUnit: 'cm' | 'in';
	age: number;
	gender: 'Male' | 'Female';
};

/**
 * Calories burned at rest in a day: the Harris-Benedict equation as revised by Roza and Shizgal in
 * 1984 (https://doi.org/10.1093/ajcn/40.1.168). It has no body fat term, because its coefficients
 * already reflect typical body composition. Null while a metric is missing, as in a form being
 * filled in.
 */
export function calculateBMR(data: CalculateBMRArgs) {
	const { bodyweight, bodyweightUnit, height, heightUnit, age, gender } = data;

	const numericInputs = [bodyweight, height, age] as const;
	if (numericInputs.some((input) => typeof input !== 'number' || isNaN(input))) {
		return null;
	}
	if (!gender) return null;

	let weightInKg = bodyweight;
	if (bodyweightUnit === 'lb') {
		weightInKg = bodyweight * 0.453592;
	}
	let heightInCm = height;
	if (heightUnit === 'in') {
		heightInCm = height * 2.54;
	}
	if (gender === 'Male') {
		return 88.362 + 13.397 * weightInKg + 4.799 * heightInCm - 5.677 * age;
	} else {
		return 447.593 + 9.247 * weightInKg + 3.098 * heightInCm - 4.33 * age;
	}
}
