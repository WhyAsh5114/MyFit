import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';
import { day, openGroup, seedHistory } from './support/diary.js';

test('a meal shows its total closed, and stays open after going back from an entry', async ({
	page
}) => {
	await signUp(page);
	await seedHistory(page, [{ offset: -1, kcal: 1300 }], -3850);
	await page.goto(`/food-diary/${day(-1)}`);

	const meal = page.getByRole('button', { name: /^No meal/ });
	await expect(meal).toContainText('1,300 kcal');
	await expect(page.getByText('Rice bowl')).toBeHidden();

	await openGroup(page, 'No meal');
	await page.getByRole('link', { name: /^Rice bowl/ }).click();
	await expect(page).toHaveURL(/edit-food\//);
	await page.goBack();
	await expect(page.getByText('Rice bowl')).toBeVisible();

	await meal.click();
	await expect(page.getByText('Rice bowl')).toBeHidden();
});

test('logging opens the group the entry went in, and + adds without opening it', async ({
	page
}) => {
	await signUp(page);
	await page.goto(`/food-diary/${day()}`);
	await page.getByRole('link', { name: 'Log activity' }).click();
	await page.getByLabel('Name').fill('Swim');
	await page.getByLabel('Calories burned').fill('150');
	await page.getByRole('button', { name: 'Log activity' }).click();
	await expect(page.getByRole('link', { name: 'Swim' })).toBeVisible();

	await page.reload();
	await expect(page.getByRole('button', { name: /^Activity/ })).toContainText('150 kcal');
	await expect(page.getByRole('link', { name: 'Swim' })).toBeHidden();
	await page.getByRole('link', { name: 'Log activity' }).click();
	await expect(page).toHaveURL(/add-activity/);
});
