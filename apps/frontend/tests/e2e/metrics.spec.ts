import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';

test('body metrics take decimals, and nothing is chosen or saved for the user', async ({
	page
}) => {
	await signUp(page);
	await page.goto('/food-diary/goals/metrics');
	const save = page.getByRole('button', { name: 'Save' });
	const required = page.getByText('Required', { exact: true });
	const bmrPending = page.getByText('Fill in your metrics to calculate');

	await save.click();
	// Weight, height, age, body fat and gender.
	await expect(required).toHaveCount(5);

	await page.getByLabel('Bodyweight').fill('70.5');
	await page.getByLabel('Height').fill('175.5');
	await page.getByLabel('Age').fill('30');
	await page.getByLabel('Body fat').fill('22.5');
	await expect(bmrPending).toBeVisible();
	await save.click();
	await expect(required).toHaveCount(1);
	await expect(page).toHaveURL(/metrics$/);

	await page.getByText('Female', { exact: true }).click();
	await expect(required).toHaveCount(0);
	await expect(bmrPending).toHaveCount(0);
	await save.click();
	await expect(page).toHaveURL(/goals$/);

	await page.goto('/food-diary/goals/metrics');
	await expect(page.getByLabel('Bodyweight')).toHaveValue('70.5');
	await expect(page.getByRole('radio', { name: 'Female' })).toBeChecked();
});
