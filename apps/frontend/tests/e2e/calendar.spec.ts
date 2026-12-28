import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';
import { day, openGroup, seedHistory } from './support/diary.js';

/** The date a calendar cell is named by, such as `December 25, 2026`. */
const longDate = (offset: number) => {
	const date = new Date();
	date.setDate(date.getDate() + offset);
	return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
};

test('the calendar marks how days went and opens the one picked', async ({ page }) => {
	await signUp(page);
	await seedHistory(page, [{ offset: -31, kcal: 1300 }], -3850);
	await page.goto(`/food-diary/${day()}`);

	await page.getByRole('button', { name: 'Choose a day' }).click();
	const calendar = page.getByRole('application', { name: 'Choose a day' });
	await expect(calendar.getByRole('button', { name: longDate(0) })).toBeVisible();
	const target = new Date(`${day(-31)}T12:00`);
	await calendar.getByLabel('month').selectOption(String(target.getMonth() + 1));
	await calendar.getByLabel('year').selectOption(String(target.getFullYear()));
	const cell = calendar.getByRole('button', { name: longDate(-31) });
	await expect(cell).toHaveAttribute('aria-description', 'On target');

	await cell.click();
	await expect(page).toHaveURL(new RegExp(`${day(-31)}$`));
	await expect(calendar).toHaveCount(0);
	await openGroup(page, 'No meal');
	await expect(page.getByText('Rice bowl')).toBeVisible();

	await page.getByRole('button', { name: 'Choose a day' }).click();
	await page.getByRole('button', { name: 'Today', exact: true }).click();
	await expect(page).toHaveURL(new RegExp(`${day()}$`));
});

test('closing the calendar stays on the day', async ({ page }) => {
	await signUp(page);
	await page.goto(`/food-diary/${day()}`);

	await page.getByRole('button', { name: 'Choose a day' }).click();
	const calendar = page.getByRole('application', { name: 'Choose a day' });
	await expect(calendar).toBeVisible();
	await expect(page).toHaveURL(/month=/);
	await page.keyboard.press('Escape');

	await expect(calendar).toHaveCount(0);
	await expect(page).toHaveURL(new RegExp(`${day()}$`));
});
