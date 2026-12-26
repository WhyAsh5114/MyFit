import { heightInCm, weightInKg } from './units.js';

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
	const { bodyweight, height, age, gender } = data;

	const numericInputs = [bodyweight, height, age] as const;
	if (numericInputs.some((input) => typeof input !== 'number' || isNaN(input))) {
		return null;
	}
	if (!gender) return null;

	const kg = weightInKg(data);
	const cm = heightInCm(data);
	if (gender === 'Male') {
		return 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age;
	} else {
		return 447.593 + 9.247 * kg + 3.098 * cm - 4.33 * age;
	}
}
