import { describe, expect, it } from 'vitest';
import { macroTrackingMetricsSchema } from '#lib/features/food-diary/macro-metrics/schema.js';

const metrics = {
	bodyweight: 70.5,
	bodyweightUnit: 'kg',
	height: 175.5,
	heightUnit: 'cm',
	gender: 'Female',
	age: 30,
	bodyFatPercentage: 22.5
};

const errorsOf = (data: unknown) =>
	macroTrackingMetricsSchema
		.safeParse(data)
		.error?.issues.map(({ path, message }) => [path[0], message]);

describe('macroTrackingMetricsSchema', () => {
	it('takes parts of a kilogram, centimetre and percent', () => {
		expect(macroTrackingMetricsSchema.parse(metrics)).toEqual(metrics);
	});

	it.each(['bodyweight', 'height', 'gender', 'age', 'bodyFatPercentage'])(
		'asks for %s while it is empty',
		(field) => {
			expect(errorsOf({ ...metrics, [field]: '' })).toEqual([[field, 'Required']]);
		}
	);
});
