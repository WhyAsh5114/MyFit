import type { MyUIMessage } from '@myfit/api';

type Part = MyUIMessage['parts'][number];

/** A call that proposes one food to log. */
export type FoodPart = Extract<Part, { type: 'tool-createFoodEntry' }>;

/** A call that looks something up and asks the user nothing. */
export type LookupPart = Extract<
	Part,
	{
		type:
			| 'tool-readFoodEntries'
			| 'tool-readActivityEntries'
			| 'tool-readRecipes'
			| 'tool-searchFoods'
			| 'tool-webSearch';
	}
>;

/** What the assistant does before it answers: thinking and looking things up. */
export type StepPart = LookupPart | Extract<Part, { type: 'reasoning' | 'step-start' }>;

/** One part to draw, or several that are drawn as one. `key` is the position of its first part. */
export type PartGroup = { key: number } & (
	| { part: Part }
	| { foods: FoodPart[] }
	| { steps: StepPart[] }
);

const isFood = (part: Part): part is FoodPart => part.type === 'tool-createFoodEntry';

export const isLookup = (part: Part): part is LookupPart =>
	part.type === 'tool-readFoodEntries' ||
	part.type === 'tool-readActivityEntries' ||
	part.type === 'tool-readRecipes' ||
	part.type === 'tool-searchFoods' ||
	part.type === 'tool-webSearch';

const isStep = (part: Part): part is StepPart =>
	isLookup(part) || part.type === 'reasoning' || part.type === 'step-start';

/** The parts from `start` on, up to the first that isn't of this kind. */
function run<P extends Part>(parts: readonly Part[], start: number, is: (part: Part) => part is P) {
	const found: P[] = [];
	for (const part of parts.slice(start)) {
		if (!is(part)) break;
		found.push(part);
	}
	return found;
}

/**
 * The parts of a message as the chat draws them. Foods proposed one right after another share a card,
 * so the user confirms them together (the model proposes each in a call of its own). The steps between
 * two things the user reads share one line.
 */
export function groupParts(parts: readonly Part[]): PartGroup[] {
	const groups: PartGroup[] = [];
	for (let key = 0; key < parts.length;) {
		const steps = run(parts, key, isStep);
		const foods = run(parts, key, isFood);
		if (steps.length > 0) groups.push({ key, steps });
		else if (foods.length > 1) groups.push({ key, foods });
		else groups.push({ key, part: parts[key] });
		key += Math.max(steps.length, foods.length, 1);
	}
	return groups;
}

/** Whether a reply has only got as far as a step, so its line of steps says it is still going. */
export function endsInStep(message: MyUIMessage | undefined): boolean {
	const last = message?.role === 'assistant' ? message.parts.at(-1) : undefined;
	return last !== undefined && isStep(last);
}
