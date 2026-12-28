import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';
import { day, seedHistory } from './support/diary.js';

// A cut to a goal of about 1,450 kcal: five days under it and the last two over.
const WEEK = [
	{ offset: -7, kcal: 1300 },
	{ offset: -6, kcal: 1300 },
	{ offset: -5, kcal: 1300 },
	{ offset: -4, kcal: 1300 },
	{ offset: -3, kcal: 1300 },
	{ offset: -2, kcal: 1700 },
	{ offset: -1, kcal: 1800 }
];

test('an over day shows a week on target, and leads to its trend', async ({ page }) => {
	await signUp(page);
	await seedHistory(page, WEEK, -3850);
	await page.goto(`/food-diary/${day(-1)}`);

	await expect(page.getByText('kcal over')).toBeVisible();
	await page.getByRole('button', { name: '7-day average' }).click();
	const average = page.getByRole('group', { name: '7-day average' });
	// 10,000 kcal eaten over 7 days.
	await expect(average).toContainText('1,429');
	await expect(average).toContainText('under');

	await average.getByRole('link', { name: 'Trend' }).click();
	await expect(page).toHaveURL(new RegExp(`${day(-1)}/trend$`));
	await expect(page.getByText('Your goal: −0.5 kg a week')).toBeVisible();
	// The middle of the chart is the fourth day, 1,300 kcal.
	await page.getByRole('img', { name: 'Calories over or under' }).click();
	await expect(page.getByRole('link', { name: 'Open day' })).toHaveAttribute(
		'href',
		new RegExp(`${day(-4)}$`)
	);
	await page.getByRole('radio', { name: '30 days' }).click();
	await expect(page.getByText('7 of 30 days logged')).toBeVisible();
	// The range is a view of the same page, so Back leaves it.
	await page.goBack();
	await expect(page).toHaveURL(new RegExp(`${day(-1)}$`));
});
