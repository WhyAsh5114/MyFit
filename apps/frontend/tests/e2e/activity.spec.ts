import { expect, test, type Page } from '@playwright/test';
import { signUp } from './support/auth.js';
import { day, openGroup } from './support/diary.js';
import { GOAL, savePart, setGoal } from './support/goal.js';
import { fakeHealth, setSteps } from './support/health.js';

/** Makes activity count the phone's steps, which `fakeHealth` has to allow. */
async function countSteps(page: Page) {
	await page.goto(`${GOAL}/activity`);
	await page.getByRole('radio', { name: 'Steps from my phone' }).click();
	await expect(page.getByText(/^Updated from Health Connect at/)).toBeVisible();
	await savePart(page);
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
	// The form puts the rejected values back, then focuses the first error. Typing before that is lost.
	await expect(page.getByLabel('Name')).toBeFocused();

	await page.getByLabel('Name').fill('Morning run');
	await page.getByLabel('Calories burned').fill('320.5');
	await page.getByRole('button', { name: 'Log activity' }).click();
	await expect(page.getByText('Must be a whole number')).toBeVisible();
	await expect(page.getByLabel('Calories burned')).toBeFocused();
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

test('a logged activity adds to the fixed one, which opens what it adds to the goal', async ({
	page
}) => {
	await signUp(page);
	await setGoal(page);
	await page.goto(`${GOAL}/activity`);
	await page.getByRole('radio', { name: 'A fixed amount' }).click();
	await expect(page.getByLabel('kcal every day')).toHaveValue('200');
	await savePart(page);

	await page.goto(`/food-diary/${day()}/add-activity`);
	await page.getByLabel('Name').fill('Swim');
	await page.getByLabel('Calories burned').fill('150');
	await page.getByRole('button', { name: 'Log activity' }).click();

	await expect(page.getByRole('button', { name: /^Activity/ })).toContainText('350 kcal');
	await expect(page.getByRole('link', { name: 'Swim' })).toBeVisible();
	await expect(page.getByText('Daily fixed activity')).toBeVisible();

	await page.getByRole('button', { name: /^Daily fixed activity/ }).click();
	const dialog = page.getByRole('dialog', { name: 'Daily fixed activity' });
	await expect(dialog).toContainText('Fixed activity +200 kcal');
	await expect(dialog).toContainText('Logged activity +150 kcal');
	await page.goBack();
	await expect(dialog).toHaveCount(0);
	await page.getByRole('button', { name: /^Daily fixed activity/ }).click();
	await dialog.getByRole('link', { name: 'Change amount' }).click();
	await expect(page).toHaveURL(/goal\/activity$/);
});

test('without a goal an activity is compared with nothing, and one that is gone says so', async ({
	page
}) => {
	await signUp(page);
	await page.goto(`/food-diary/${day()}/add-activity`);
	await expect(page.getByLabel('Name')).toBeVisible();
	await expect(page.getByText('After', { exact: true })).toHaveCount(0);

	await page.goto(`/food-diary/${day()}/edit-activity/${crypto.randomUUID()}`);
	await expect(page.getByText('Activity not found')).toBeVisible();
	await page.getByRole('link', { name: 'Back to diary' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day()}$`));
});

test('daily steps open their page, where a refresh changes the count and the goal', async ({
	page
}) => {
	await fakeHealth(page, 5000);
	await signUp(page);
	await setGoal(page);
	await countSteps(page);
	await page.goto(`/food-diary/${day()}`);
	await openGroup(page, 'Activity');
	await page.getByRole('link', { name: /^Daily steps/ }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day()}/steps$`));
	await expect(page.getByText('5,000', { exact: true }).first()).toBeVisible();

	await setSteps(page, 10_000);
	await page.getByRole('button', { name: 'Refresh steps' }).click();
	await expect(page.getByText('10,000', { exact: true }).first()).toBeVisible();
	await expect(page.getByText(/^Updated from Health Connect at/)).toBeVisible();

	await page.goBack();
	await expect(page.getByRole('link', { name: /^Daily steps/ })).toContainText('10,000 steps');
});

test('without access to Health the steps page asks for it, then counts', async ({ page }) => {
	await fakeHealth(page, 5000);
	await signUp(page);
	await setGoal(page);
	await countSteps(page);
	await fakeHealth(page, 5000, { allowed: false });
	await page.goto(`/food-diary/${day()}/steps`);

	await page.getByRole('button', { name: 'Allow access' }).click();

	await expect(page.getByText('5,000', { exact: true }).first()).toBeVisible();
	await expect(page.getByRole('button', { name: 'Refresh steps' })).toBeVisible();
});

test('steps can be chosen for the goal once access is allowed there', async ({ page }) => {
	await fakeHealth(page, 5000, { allowed: false });
	await signUp(page);
	await setGoal(page);
	await page.goto(`${GOAL}/activity`);
	await page.getByRole('radio', { name: 'Steps from my phone' }).click();
	await expect(page.getByText('Let MyFit read your steps from Health Connect.')).toBeVisible();
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('alert')).toContainText('To use this, allow MyFit');

	await page.getByRole('button', { name: 'Allow access' }).click();
	await expect(page.getByText('5,000', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Allow access' })).toHaveCount(0);
	await savePart(page);
});
