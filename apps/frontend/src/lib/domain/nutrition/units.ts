type Weight = { bodyweight: number; bodyweightUnit: 'kg' | 'lb' };
type Height = { height: number; heightUnit: 'cm' | 'in' };

export const KG_PER_LB = 0.453592;
export const CM_PER_IN = 2.54;

export const weightInKg = ({ bodyweight, bodyweightUnit }: Weight) =>
	bodyweightUnit === 'kg' ? bodyweight : bodyweight * KG_PER_LB;

export const heightInCm = ({ height, heightUnit }: Height) =>
	heightUnit === 'cm' ? height : height * CM_PER_IN;
