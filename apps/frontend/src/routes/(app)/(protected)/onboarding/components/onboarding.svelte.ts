import { afterNavigate, goto, onNavigate, snapshot } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import { useSaveGoal } from '#lib/features/food-diary/goal/mutations/save.js';
import type { Goal, GoalChanges } from '#lib/features/food-diary/goal/schema.js';
import posthog from 'posthog-js';
import { createContext } from 'svelte';
import { prefersReducedMotion } from 'svelte/motion';

/** The steps in order, each with its page. */
export const STEPS = [
	{ name: 'about', path: 'onboarding' },
	{ name: 'body', path: 'onboarding/body' },
	{ name: 'activity', path: 'onboarding/activity' },
	{ name: 'weight-change', path: 'onboarding/weight-change' },
	{ name: 'macros', path: 'onboarding/macros' }
] as const;

type Body = NonNullable<Goal['body']>;
export const MEASURES = ['bodyweight', 'height', 'age'] as const;
export type Measure = (typeof MEASURES)[number];

/** Where the ruler starts for someone who hasn't set their body yet. */
const FIRST_BODY = {
	bodyweight: 70,
	bodyweightUnit: 'kg',
	height: 170,
	heightUnit: 'cm',
	age: 30,
	bodyFatPercentage: null
} satisfies Omit<Body, 'gender'>;

type Draft = {
	gender: Body['gender'] | null;
	body: Omit<Body, 'gender'>;
	/** The measures the user has set, so none is saved at its starting value unseen. */
	measured: Measure[];
	activity: Goal['activity'];
	weightChange: Goal['weightChange'];
	macros: Goal['macros'];
};

function draftOf({ body, ...rest }: Goal): Draft {
	if (!body) return { ...rest, gender: null, body: { ...FIRST_BODY }, measured: [] };
	const { gender, ...measures } = body;
	return { ...rest, gender, body: measures, measured: [...MEASURES] };
}

/**
 * The goal being set up, shared by the steps and the gauge above them. Each step saves its own part
 * before the next one opens, so closing the app halfway keeps what was done.
 */
class Onboarding {
	draft: Draft;
	#userId: string;
	#saveGoal = useSaveGoal();
	#leaving = $state(false);
	/** Set while the steps are taken out of the history, so none shows on the way. */
	hidden = $state(false);
	/** Called when a navigation is done. */
	arrived = () => {};

	constructor(userId: string, saved: Goal) {
		this.#userId = userId;
		this.draft = $state(draftOf(saved));
	}

	/** The step on screen, counted from 0. */
	step = $derived(
		Math.max(
			0,
			STEPS.findIndex(({ path }) => resolve(path) === page.url.pathname)
		)
	);

	/** Whether Settings opened it again. In the URL of every step, so a reload keeps it. */
	redo = $derived(page.url.searchParams.has('redo'));

	/** The draft as a goal. It has no body until the gender is chosen, which the BMR needs. */
	goal = $derived.by((): Goal => {
		const { gender, body, activity, weightChange, macros } = this.draft;
		return { body: gender && { ...body, gender }, activity, weightChange, macros };
	});

	/** The body to save, once every measure is set. Until then there is no goal to keep. */
	bodyChange = $derived(
		this.goal.body && MEASURES.every((measure) => this.draft.measured.includes(measure))
			? { body: this.goal.body }
			: null
	);

	get isPending() {
		return this.#saveGoal.isPending || this.#leaving;
	}

	stepHref(step: number) {
		const { path } = STEPS[step];
		return this.redo ? resolve(`${path}?redo`) : resolve(path);
	}

	/** Saves this step's part, then opens the next step, or the diary after the last one or a skip. */
	async finishStep(changes: GoalChanges | null, { skip = false } = {}) {
		const step = this.step;
		if (changes) await this.#saveGoal.mutateAsync({ changes, userId: this.#userId });

		if (step + 1 < STEPS.length && !skip) {
			return goto(this.stepHref(step + 1), { state: { onboardingDepth: this.#depth + 1 } });
		}

		this.#leaving = true;
		posthog.capture('onboarding_completed', {
			last_step: STEPS[step].name,
			skipped: skip,
			redo: this.redo
		});
		if (!document.startViewTransition || prefersReducedMotion.current) return this.#openDiary();
		// The gauge turns into the diary's own, which has the same `view-transition-name`.
		await document.startViewTransition(() => this.#openDiary()).updateCallbackDone;
	}

	get #depth() {
		return page.state.onboardingDepth ?? 0;
	}

	/** Puts the diary in place of all the steps, so Back from it never returns to one. */
	async #openDiary() {
		this.hidden = true;
		if (this.#depth > 0) {
			const arrived = new Promise<void>((resolve) => (this.arrived = resolve));
			history.go(-this.#depth);
			await arrived;
		}
		await goto(resolve('food-diary'), { replace: true });
	}
}

const [getOnboarding, setOnboarding] = createContext<Onboarding>();
export { getOnboarding };

/** Starts onboarding for the steps below this layout. */
export function startOnboarding(userId: string, saved: Goal) {
	const onboarding = setOnboarding(new Onboarding(userId, saved));

	// Back from the docs starts this layout again: carry on from what was typed. Between steps the
	// draft is still here and newer than the one kept with the older step.
	let fresh = true;
	onNavigate(() => {
		fresh = false;
	});
	afterNavigate(() => onboarding.arrived());
	snapshot({
		id: 'onboarding',
		capture: () => $state.snapshot(onboarding.draft),
		restore: (draft) => {
			if (fresh) onboarding.draft = draft;
		}
	});
	return onboarding;
}

/** Whether a step's form was sent by Set up later or Skip the rest, in the header. */
export const isSkip = (submitter: HTMLElement | null) =>
	submitter instanceof HTMLButtonElement && submitter.value === 'skip';

/** The form of the step on screen, so the header's skip button can send it. */
export const STEP_FORM_ID = 'onboarding-step';
