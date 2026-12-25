import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';

test('the weight change moves by 0.1 kg, and an older 0.25 kg goal is kept until changed', async ({
	page
}) => {
	await signUp(page);
	await page.goto('/food-diary/goals/targets');
	const lower = page.getByRole('button', { name: '0.1 kg lower' });
	const slider = page.getByRole('slider', { name: 'Weight change per week' });

	await lower.click();
	await lower.click();
	await lower.click();
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.3');
	await expect(page.getByText('-2,310 kcal')).toBeVisible();
	await page.getByRole('button', { name: 'Save' }).click();
	await page.waitForURL(/goals$/);

	// Goals used to be set in steps of 0.25 kg, which the form can no longer make.
	await page.evaluate(
		() =>
			new Promise<void>((resolve, reject) => {
				const open = indexedDB.open('myfit');
				open.onerror = () => reject(open.error);
				open.onsuccess = () => {
					const store = [...open.result.objectStoreNames].find((name) =>
						/^macroTargets$/i.test(name)
					);
					if (!store) return reject(new Error('No macro targets store'));
					const transaction = open.result.transaction(store, 'readwrite');
					const cursor = transaction.objectStore(store).openCursor();
					cursor.onsuccess = () => {
						if (!cursor.result) return;
						cursor.result.update({ ...cursor.result.value, weeklyCaloricChange: -1925 });
						cursor.result.continue();
					};
					transaction.onerror = () => reject(transaction.error);
					transaction.oncomplete = () => {
						open.result.close();
						resolve();
					};
				};
			})
	);
	await page.goto('/food-diary/goals/targets');
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.25');
	await expect(page.getByText('-1,925 kcal')).toBeVisible();
	await slider.press('ArrowRight');
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.2');
});

test('macro targets that miss 100% say so, and thirds of 100% are saved', async ({ page }) => {
	await signUp(page);
	await page.goto('/food-diary/goals/targets');
	const save = page.getByRole('button', { name: 'Save' });
	const error = page.getByText('Macro targets must add up to 100%');

	await page.locator('input[name=carbsG]').fill('40');
	await save.click();
	await expect(error).toBeVisible();
	await expect(page).toHaveURL(/targets$/);

	await page.locator('input[name=proteinG]').fill('33.3');
	await page.locator('input[name=carbsG]').fill('33.4');
	await page.locator('input[name=fatG]').fill('33.3');
	await save.click();
	await expect(page).toHaveURL(/goals$/);
});
