type Weight = { bodyweight: number; bodyweightUnit: 'kg' | 'lb' };
type Height = { height: number; heightUnit: 'cm' | 'in' };

export const weightInKg = ({ bodyweight, bodyweightUnit }: Weight) =>
	bodyweightUnit === 'kg' ? bodyweight : bodyweight * 0.453592;

export const heightInCm = ({ height, heightUnit }: Height) =>
	heightUnit === 'cm' ? height : height * 2.54;
