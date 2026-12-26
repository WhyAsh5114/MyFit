import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';

test('meals are edited from the diary, which opens again on the same day', async ({ page }) => {
	await signUp(page);
	const date = new Date();
	date.setDate(date.getDate() - 2);
	const diary = `/food-diary/${date.toLocaleDateString('en-CA')}`;
	await page.goto(diary);
	await page.getByRole('link', { name: 'Edit meals' }).click();
	await expect(page).toHaveURL(/food-diary\/meals\?date=/);
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(diary);
});
