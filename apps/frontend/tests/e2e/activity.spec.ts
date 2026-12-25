import { expect, test, type Page } from '@playwright/test';
import { signUp } from './support/auth.js';

/** The diary day `offset` days from today, as the route spells it. */
const day = (offset = 0) => {
	const date = new Date();
	date.setDate(date.getDate() + offset);
	return date.toLocaleDateString('en-CA');
};

/** Sets the body metrics, which give the day a calorie goal. */
async function setGoal(page: Page) {
	await page.goto('/food-diary/goals/metrics');
	await page.getByLabel('Bodyweight').fill('80');
	await page.getByLabel('Height').fill('180');
	await page.getByLabel('Age').fill('30');
	await page.getByLabel('Body fat').fill('18');
	await page.getByText('Male', { exact: true }).click();
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(/goals$/);
}

/** The kcal a bar's row reads, found by its label. */
const kcalOf = async (page: Page, label: string) => {
	const row = page.getByText(label, { exact: true }).locator('..');
	return Number((await row.innerText()).replace(/\D/g, ''));
};

test('an activity is logged on the open day, edited, deleted and put back', async ({ page }) => {
	await signUp(page);
	await setGoal(page);
	// Not today, to show the entry lands on the day that is open. A goal set today has no past days.
	const tomorrow = day(1);

	await page.goto(`/food-diary/${tomorrow}`);
	await page.getByRole('link', { name: 'Activity' }).click();
	await expect(page).toHaveURL(/add-activity$/);
	await expect(page.getByLabel('Name')).toBeFocused();

	// Until calories are typed, both rows say where the day stands.
	const now = await kcalOf(page, 'Now');
	expect(await kcalOf(page, 'After')).toBe(now);
	await page.getByRole('button', { name: 'Log activity' }).click();
	await expect(page.getByText('Required')).toHaveCount(2);

	await page.getByLabel('Name').fill('Morning run');
	await page.getByLabel('Calories burned').fill('320.5');
	await page.getByRole('button', { name: 'Log activity' }).click();
	await expect(page.getByText('Must be a whole number')).toBeVisible();
	await page.getByLabel('Calories burned').fill('320');
	await expect.poll(() => kcalOf(page, 'After')).toBe(now + 320);
	expect(await kcalOf(page, 'Now')).toBe(now);
	await page.getByRole('button', { name: 'Log activity' }).click();

	await expect(page).toHaveURL(new RegExp(`/food-diary/${tomorrow}$`));
	const entry = page.getByRole('link', { name: 'Morning run' });
	await expect(entry).toContainText('320');

	// Editing starts from the day without this entry.
	await entry.click();
	await expect(page.getByLabel('Calories burned')).toHaveValue('320');
	expect(await kcalOf(page, 'Without')).toBe(now);
	await page.getByLabel('Calories burned').fill('250');
	await page.getByRole('button', { name: 'Update entry' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${tomorrow}$`));
	await expect(entry).toContainText('250');

	await entry.click();
	await page.getByRole('button', { name: 'Delete entry' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${tomorrow}$`));
	await expect(entry).toHaveCount(0);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(entry).toContainText('250');

	await page.goto(`/food-diary/${day()}`);
	await expect(page.getByText('Today', { exact: true })).toBeVisible();
	await expect(entry).toHaveCount(0);
});

test('a logged activity adds to the fixed one, which has no page of its own', async ({ page }) => {
	await signUp(page);
	await page.goto('/food-diary/goals/activity');
	await page.getByRole('radio', { name: /^Static/ }).click();
	await page.getByPlaceholder('daily cals').fill('200');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(/goals$/);

	await page.goto(`/food-diary/${day()}/add-activity`);
	// Without body metrics there is no goal to compare with.
	await expect(page.getByLabel('Name')).toBeVisible();
	await expect(page.getByText('After', { exact: true })).toHaveCount(0);
	await page.getByLabel('Name').fill('Swim');
	await page.getByLabel('Calories burned').fill('150');
	await page.getByRole('button', { name: 'Log activity' }).click();

	await expect(page.getByRole('link', { name: 'Activity' })).toContainText('350 kcal');
	await expect(page.getByRole('link', { name: 'Swim' })).toBeVisible();
	await expect(page.getByText('Daily fixed activity')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Daily fixed activity' })).toHaveCount(0);
});

test('tapping Save twice on the activity goal saves it once', async ({ page }) => {
	await signUp(page);
	await page.goto('/food-diary/goals/activity');
	await page.getByRole('radio', { name: /^Static/ }).click();
	await page.getByPlaceholder('daily cals').fill('200');
	await page.getByRole('button', { name: 'Save' }).dblclick();
	await expect(page).toHaveURL(/goals$/);

	const saved = await page.evaluate(
		() =>
			new Promise<number>((resolve, reject) => {
				const open = indexedDB.open('myfit');
				open.onerror = () => reject(open.error);
				open.onsuccess = () => {
					const store = [...open.result.objectStoreNames].find((name) =>
						/^activityPreferences$/i.test(name)
					);
					if (!store) return reject(new Error('No activity preferences store'));
					const count = open.result.transaction(store).objectStore(store).count();
					count.onerror = () => reject(count.error);
					count.onsuccess = () => {
						open.result.close();
						resolve(count.result);
					};
				};
			})
	);
	expect(saved).toBe(1);
});

test('an activity that is gone says so and leads back to the day', async ({ page }) => {
	await signUp(page);
	await page.goto(`/food-diary/${day()}/edit-activity/${crypto.randomUUID()}`);
	await expect(page.getByText('Activity not found')).toBeVisible();
	await page.getByRole('link', { name: 'Back to diary' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day()}$`));
});
