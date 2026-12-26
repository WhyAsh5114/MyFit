import ActivityIcon from '@lucide/svelte/icons/activity';
import ChartPieIcon from '@lucide/svelte/icons/chart-pie';
import PersonStandingIcon from '@lucide/svelte/icons/person-standing';
import TrendingUpDownIcon from '@lucide/svelte/icons/trending-up-down';
import { m } from '#lib/paraglide/messages.js';

/** The parts of the goal by the name of their page, in the order the overview lists them. */
export const GOAL_PARTS = {
	body: {
		icon: PersonStandingIcon,
		title: m['foodDiary.goal.body'],
		description: m['foodDiary.goal.bodyDescription']
	},
	activity: {
		icon: ActivityIcon,
		title: m['foodDiary.activityTitle'],
		description: m['foodDiary.goal.activityDescription']
	},
	'weight-change': {
		icon: TrendingUpDownIcon,
		title: m['foodDiary.goal.weightChange'],
		description: m['foodDiary.goal.weightChangeDescription']
	},
	macros: {
		icon: ChartPieIcon,
		title: m['foodDiary.goal.macros'],
		description: m['foodDiary.goal.macrosDescription']
	}
};

export type GoalPart = keyof typeof GOAL_PARTS;
