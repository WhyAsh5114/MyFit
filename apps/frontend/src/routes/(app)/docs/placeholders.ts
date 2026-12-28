import {
	calculateActivityCalories,
	NET_WALKING_KCAL_PER_KG_KM
} from '#lib/domain/nutrition/activity-calories.js';
import { CALORIES_PER_KILOGRAM } from '#lib/domain/nutrition/constants.js';
import { MICRONUTRIENTS } from '#lib/domain/nutrition/micronutrients.js';
import {
	advisedKgPerWeek,
	GALLSTONE_KG,
	LOSS_RATE,
	LOW_GOAL_KCAL,
	MAX_LOSS_KG,
	MAX_SURPLUS_KCAL,
	VERY_LOW_GOAL_KCAL
} from '#lib/domain/nutrition/pace-advice.js';
import { calculateDailyNutritionStats } from '#lib/domain/nutrition/stats.js';
import { FALLBACK_TEF_RATE, TEF_RATES } from '#lib/domain/nutrition/tef.js';
import { MAX_KG_PER_WEEK } from '#lib/domain/nutrition/weight-change.js';
import { nutrientLabel } from '#lib/features/food-diary/_common/nutrients.js';
import { formatNumber } from '#lib/format.js';
import { m } from '#lib/paraglide/messages.js';

const percent = (rate: number) => `${formatNumber(rate * 100, 1)}%`;
const kcal = (value = 0) => `${formatNumber(value)}${m['foodDiary.kcalUnit']()}`;
const signed = (value = 0) =>
	value < 0
		? m['foodDiary.goalBreakdown.minusKcal']({ kcal: formatNumber(-value) })
		: m['foodDiary.goalBreakdown.plusKcal']({ kcal: formatNumber(value) });
const nutrients = (limit: 'floor' | 'ceiling') =>
	MICRONUTRIENTS.filter((nutrient) => nutrient.limit === limit)
		.map((nutrient) => nutrientLabel(nutrient.key))
		.join(', ');

// The person in the worked example on the calculations page.
const METRICS = {
	bodyweight: 80,
	bodyweightUnit: 'kg',
	height: 180,
	heightUnit: 'cm',
	age: 30,
	gender: 'Male'
} as const;
const STEPS = 8000;
const example = calculateDailyNutritionStats({
	metrics: METRICS,
	weeklyCaloricChange: -0.25 * CALORIES_PER_KILOGRAM,
	foodEntries: [
		{
			energyKcal_100g: 370,
			carbohydratesG_100g: 62,
			fatG_100g: 7,
			proteinsG_100g: 13,
			quantityG: 50
		}
	],
	activityEntries: [{ calories: calculateActivityCalories({ ...METRICS, stepCount: STEPS }) }]
});

/** What `{{name}}` stands for in the pages, so they can't drift from the app. */
export const PLACEHOLDERS = {
	// Names on screen.
	diary: m['nav.foodDiary'],
	setGoal: m['foodDiary.setGoal'],
	start: m['onboarding.start'],
	next: m['onboarding.next'],
	openDiary: m['onboarding.openDiary'],
	setUpLater: m['onboarding.setUpLater'],
	settings: m['nav.settings'],
	goalSetup: m['onboarding.redoTitle'],
	backToDiary: m['foodDiary.backToDiary'],
	body: m['foodDiary.goal.body'],
	save: m['foodDiary.metrics.save'],
	breakfast: m['foodDiary.defaultMealBreakfast'],
	addManually: m['foodDiary.addManually'],
	done: m['foodDiary.nutritionDone'],
	logFood: m['foodDiary.logFood'],
	yourFoods: m['foodDiary.yourFoods'],
	deleteEntry: m['foodDiary.deleteEntry'],
	goalButton: m['foodDiary.goalBreakdown.button'],
	tef: m['foodDiary.goalBreakdown.tef'],
	addFood: m['foodDiary.addFood'],
	scanBarcode: m['foodDiary.scanBarcode'],
	foodDatabase: m['foodDiary.foodDatabase'],
	logWithChat: m['foodDiary.logWithChat'],
	log: m['common.log'],
	updateEntry: m['foodDiary.updateEntry'],
	undo: m['common.undo'],
	editGoal: m['foodDiary.editGoal'],
	activity: m['foodDiary.activityTitle'],
	dailySteps: m['foodDiary.activity.dailySteps'],
	refreshSteps: m['foodDiary.steps.refresh'],
	logActivity: m['foodDiary.logActivity'],
	manual: m['foodDiary.activityGoal.manual'],
	static: m['foodDiary.activityGoal.static'],
	dynamic: m['foodDiary.activityGoal.dynamic'],
	weightChange: m['foodDiary.goal.weightChange'],
	macros: m['foodDiary.goal.macros'],
	percentage: m['foodDiary.targets.percentage'],
	absolute: m['foodDiary.targets.absolute'],
	recipes: m['foodDiary.recipesTitle'],
	create: m['foodDiary.recipes.create'],
	allRecipes: m['foodDiary.recipes.all'],
	addFoods: m['foodDiary.recipes.addFoods'],
	saveRecipe: m['foodDiary.recipes.save'],
	chat: m['nav.chat'],
	goals: m['breadcrumb.goals'],
	bmr: m['foodDiary.metrics.bmr'],
	macroTargets: m['foodDiary.targets.macroTargets'],
	warning: m['foodDiary.nutritionInaccurateEntries'],
	carbs: m['macro.carbs'],
	fat: m['macro.fat'],
	protein: m['macro.protein'],
	alcohol: m['nutrient.alcoholG_100g'],
	goalCut: m['foodDiary.share.goalCut'],
	goalMaintain: m['foodDiary.share.goalMaintain'],
	goalBulk: m['foodDiary.share.goalBulk'],

	// Values the app calculates with.
	kcalPerKg: () => formatNumber(CALORIES_PER_KILOGRAM),
	walkingRate: () => formatNumber(NET_WALKING_KCAL_PER_KG_KM, 2),
	carbsTef: () => percent(TEF_RATES.carbs),
	fatTef: () => percent(TEF_RATES.fat),
	proteinTef: () => percent(TEF_RATES.protein),
	alcoholTef: () => percent(TEF_RATES.alcohol),
	fallbackTef: () => percent(FALLBACK_TEF_RATE),
	maxPaceKg: () => formatNumber(MAX_KG_PER_WEEK),
	lossRate: () => percent(LOSS_RATE),
	maxLossKg: () => formatNumber(MAX_LOSS_KG),
	gallstoneKg: () => formatNumber(GALLSTONE_KG, 1),
	maxSurplusKcal: () => formatNumber(MAX_SURPLUS_KCAL),
	maxGainKg: () => formatNumber(advisedKgPerWeek(METRICS, 'gain'), 1),
	lowGoalKcal: () => formatNumber(LOW_GOAL_KCAL),
	veryLowGoalKcal: () => formatNumber(VERY_LOW_GOAL_KCAL),
	nutrientsToReach: () => nutrients('floor'),
	nutrientsToLimit: () => nutrients('ceiling'),

	// The worked example, from the diary's own functions.
	exampleBmr: () => kcal(example?.bmr),
	exampleSteps: () => formatNumber(STEPS),
	exampleActivity: () => signed(example?.caloriesBurned),
	exampleTef: () => signed(example?.tef.total),
	exampleChange: () => signed(example?.dailyCaloricChange),
	exampleGoal: () => kcal(example?.calorieGoal),
	exampleEaten: () => kcal(example?.caloriesConsumed),
	exampleLeft: () => kcal(example?.caloriesRemaining)
} satisfies Record<string, () => string>;

export type Placeholder = keyof typeof PLACEHOLDERS;
