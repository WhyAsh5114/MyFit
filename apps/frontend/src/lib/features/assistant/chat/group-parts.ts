import type { MyUIMessage } from '@myfit/api';

type Part = MyUIMessage['parts'][number];

/** A call that proposes one food to log. */
export type FoodPart = Extract<Part, { type: 'tool-createFoodEntry' }>;

/** One part to draw, or the foods that share a card. `key` is the position of its first part. */
export type PartGroup = { key: number } & ({ part: Part } | { foods: FoodPart[] });

/**
 * The parts of a message as the chat draws them: foods proposed one right after another are one
 * group, so the user confirms them together. The model proposes each food in a call of its own.
 */
export function groupParts(parts: readonly Part[]): PartGroup[] {
	const groups: PartGroup[] = [];
	for (let start = 0; start < parts.length;) {
		const foods: FoodPart[] = [];
		for (const part of parts.slice(start)) {
			if (part.type !== 'tool-createFoodEntry') break;
			foods.push(part);
		}
		groups.push(foods.length > 1 ? { key: start, foods } : { key: start, part: parts[start] });
		start += Math.max(foods.length, 1);
	}
	return groups;
}
