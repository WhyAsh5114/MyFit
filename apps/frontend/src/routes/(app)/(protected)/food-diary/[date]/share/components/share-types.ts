import gymPhoto from '#lib/assets/backdrops/gym.webp';
import mealPhoto from '#lib/assets/backdrops/meal.webp';
import saladPhoto from '#lib/assets/backdrops/salad.webp';
import loginFood from '#lib/assets/login-food.webp';

export const SHARE_CARDS = ['macros', 'micros', 'activity', 'meals'] as const;
export type ShareCardKind = (typeof SHARE_CARDS)[number];

export const SHARE_THEMES = ['photo', 'dark'] as const;
export type ShareTheme = (typeof SHARE_THEMES)[number];

export const SHARE_FORMATS = ['4:5', '9:16'] as const;
export type ShareFormat = (typeof SHARE_FORMATS)[number];

/** Fixed logical poster dimensions so layout never reflows across screen sizes or aspect ratios. */
export const CARD_WIDTH = 360;
export const CARD_HEIGHT: Record<ShareFormat, number> = {
	'4:5': 450,
	'9:16': 640
};
export const EXPORT_SCALE = 3;

export const CARD_BACKDROPS: Record<ShareCardKind, string> = {
	macros: loginFood,
	micros: saladPhoto,
	activity: gymPhoto,
	meals: mealPhoto
};

export type SharePrivacy = {
	hideCalories: boolean;
	hideTargets: boolean;
	hideDate: boolean;
};
