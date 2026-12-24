import { describe, expect, it } from 'vitest';
import { activityFormSchema } from '#lib/features/food-diary/activity-entry/model/schema.js';

const errorsOf = (data: unknown) =>
	activityFormSchema.safeParse(data).error?.issues.map(({ path, message }) => [path[0], message]);

describe('activityFormSchema', () => {
	it('takes a name and whole calories, and trims the name', () => {
		expect(activityFormSchema.parse({ name: ' Morning run ', calories: 320 })).toEqual({
			name: 'Morning run',
			calories: 320
		});
	});

	it.each([
		['an empty name', { name: '  ', calories: 100 }, 'name', 'Required'],
		['no calories yet', { name: 'Run', calories: '' }, 'calories', 'Required'],
		['zero calories', { name: 'Run', calories: 0 }, 'calories', 'Must be more than 0'],
		['part of a calorie', { name: 'Run', calories: 1.5 }, 'calories', 'Must be a whole number'],
		['a typo', { name: 'Run', calories: 1e10 }, 'calories', 'Must be 100,000 or less']
	])('rejects %s', (_, data, field, message) => {
		expect(errorsOf(data)).toEqual([[field, message]]);
	});
});
