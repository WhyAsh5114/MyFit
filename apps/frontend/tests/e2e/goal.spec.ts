import { expect, test, type Page } from '@playwright/test';
import { blockApi, signUp } from './support/auth.js';
import { countRows, fillBody, GOAL, part, savePart, setGoal } from './support/goal.js';

const DIARY = /food-diary\/\d{4}-\d\d-\d\d$/;

/** The goal the open part's form would give, above its Save button. */
const result = (page: Page) => page.getByTestId('goal-result');

test('a new user sets a goal from the diary, and nothing is chosen for them', async ({ page }) => {
	await signUp(page);
	await page.goto('/food-diary');
	await page.getByRole('link', { name: 'Set goal' }).click();
	// Straight to Body, because there is no goal without it.
	await expect(page).toHaveURL(`${GOAL}/body`);
	const required = page.getByText('Required', { exact: true });
	const pending = page.getByText('Fill in Body to see your goal');

	await page.getByRole('button', { name: 'Save' }).click();
	// Weight, height, age and gender. Body fat is optional.
	await expect(required).toHaveCount(4);
	await expect(page.getByLabel('Bodyweight')).toBeFocused();

	await page.getByLabel('Bodyweight').fill('70.5');
	await page.getByLabel('Height').fill('175.5');
	await page.getByLabel('Age').fill('30');
	await expect(pending).toBeVisible();
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(required).toHaveCount(1);
	await expect(page).toHaveURL(`${GOAL}/body`);

	await page.getByText('Female', { exact: true }).click();
	await expect(required).toHaveCount(0);
	await expect(pending).toHaveCount(0);
	await savePart(page);
	await part(page, 'Body').click();
	await expect(page.getByLabel('Bodyweight')).toHaveValue('70.5');
	await expect(page.getByRole('radio', { name: 'Female' })).toBeChecked();

	await page.goBack();
	await page.getByRole('link', { name: 'Back to diary' }).click();
	await expect(page.getByRole('button', { name: 'Calorie goal breakdown' })).toBeVisible();
});

test('without Body, the goal page asks for it and the other parts can still be set', async ({
	page
}) => {
	await signUp(page);
	await page.goto(GOAL);
	await expect(page.getByText('Fill in Body to see your goal')).toBeVisible();
	await part(page, 'Weight change').click();
	await page.getByRole('button', { name: '0.1 kg lower' }).click();
	await savePart(page);
	await expect(part(page, 'Weight change')).toContainText('−0.1 kg a week');
	await expect(page.getByText('Fill in Body to see your goal')).toBeVisible();
	expect(await countRows(page, 'macroMetrics')).toBe(0);
});

test('each part has its own page, which shows the goal it would give', async ({ page }) => {
	await signUp(page);
	await page.goto(`${GOAL}/body`);
	await fillBody(page);
	// 1,853.6 kcal at rest, split 30/30/40.
	await expect(result(page)).toContainText('1,854');
	await savePart(page);
	const card = page.locator('[data-slot=card]').first();
	await expect(card).toContainText('1,854');
	await expect(card).toContainText('P 185 g');

	await part(page, 'Activity').click();
	await page.getByRole('radio', { name: 'A fixed amount' }).click();
	await expect(result(page)).toContainText('2,054');
	await page.getByRole('button', { name: '50 kcal more' }).click();
	await expect(result(page)).toContainText('2,104');
	await savePart(page);
	await expect(part(page, 'Activity')).toContainText('+250 kcal');

	await part(page, 'Weight change').click();
	await page.getByRole('button', { name: '0.1 kg lower' }).click();
	await expect(result(page)).toContainText('1,994');
	await savePart(page);
	await expect(card).toContainText('1,994');
	await expect(part(page, 'Weight change')).toContainText('−0.1 kg a week');

	// The drawer explains the same goal, and its rows open their own page.
	await page.getByRole('link', { name: 'Back to diary' }).click();
	await page.getByRole('button', { name: 'Calorie goal breakdown' }).click();
	const drawer = page.getByRole('dialog', { name: "Today's calorie goal" });
	await expect(drawer.getByRole('link', { name: /^Body/ })).toContainText('80 kg · 180 cm');
	await expect(drawer.getByRole('link', { name: /^Activity/ })).toContainText('A fixed amount');
	await drawer.getByRole('link', { name: /^Activity/ }).click();
	await expect(page.getByLabel('kcal every day')).toHaveValue('250');

	// Only the part that changed is saved again: Activity three times, targets twice.
	await page.getByLabel('kcal every day').fill('300');
	await savePart(page);
	expect(await countRows(page, 'activityPreferences')).toBe(3);
	expect(await countRows(page, 'macroMetrics')).toBe(1);
	expect(await countRows(page, 'macroTargets')).toBe(2);
});

test('Back after saving never returns to the saved form', async ({ page }) => {
	await signUp(page);
	await setGoal(page);
	await page.goto('/food-diary');
	await expect(page).toHaveURL(DIARY);
	await page.getByRole('button', { name: 'Calorie goal breakdown' }).click();
	const drawer = page.getByRole('dialog', { name: "Today's calorie goal" });

	// From the goal page, saving is a step back to it.
	await drawer.getByRole('link', { name: 'Edit goal' }).click();
	await part(page, 'Macros').click();
	await savePart(page);
	await page.goBack();
	await expect(page).toHaveURL(DIARY);

	// From the breakdown, the goal page takes the form's place.
	await expect(drawer).toBeVisible();
	await drawer.getByRole('link', { name: /^Body/ }).click();
	await savePart(page);
	await page.goBack();
	await expect(page).toHaveURL(DIARY);
});

test('tapping Save twice saves the goal once', async ({ page }) => {
	await signUp(page);
	await page.goto(GOAL);
	await part(page, 'Body').click();
	await fillBody(page);
	await page.getByRole('button', { name: 'Save' }).dblclick();
	await expect(part(page, 'Body')).toContainText('80 kg');
	await expect(page).toHaveURL(GOAL);
	expect(await countRows(page, 'macroMetrics')).toBe(1);
});

test("steps show what they would add, and can't be chosen without Health", async ({ page }) => {
	await signUp(page);
	await setGoal(page);
	await page.goto(`${GOAL}/activity`);
	await page.getByRole('radio', { name: 'Steps from my phone' }).click();
	await expect(page.getByText('10,000 steps would add about 350 kcal for you.')).toBeVisible();
	await expect(page.getByTestId('goal-result')).toContainText(/1,854\s*kcal\s*\+ your steps/);
	await expect(page.getByText('Health data is not available on this device.')).toBeVisible();
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByText('Choose another option to continue')).toBeVisible();
	await expect(page).toHaveURL(`${GOAL}/activity`);

	await page.getByRole('radio', { name: 'Only what I log' }).click();
	await savePart(page);
});

test('links still open in the app after a part is opened directly', async ({ page }) => {
	await signUp(page);
	await page.goto(`${GOAL}/weight-change`);
	await expect(page.getByRole('slider', { name: 'Weight change per week' })).toBeVisible();
	// Gone if the link loads the whole app again.
	await page.evaluate(() => Object.assign(window, { sameDocument: true }));
	await page.getByRole('navigation', { name: 'breadcrumb' }).getByRole('link').first().click();
	await expect(page).not.toHaveURL(/weight-change/);
	expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);
});

test('a pace faster than advised shows why, and never stops the user', async ({ page }) => {
	await signUp(page);
	await setGoal(page);
	await page.goto(`${GOAL}/weight-change`);
	const slider = page.getByRole('slider', { name: 'Weight change per week' });
	const note = page.getByRole('main').getByRole('status');
	const step = async (direction: 'lower' | 'higher', times: number) => {
		for (let i = 0; i < times; i++) {
			await page.getByRole('button', { name: `0.1 kg ${direction}` }).click();
		}
	};

	// 1,854 kcal at rest: at −0.5 kg a week 1,304 are left, and at −0.6 kg 1,194.
	await step('lower', 5);
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.5');
	await expect(note).toBeEmpty();
	await step('lower', 1);
	await expect(note).toContainText('Your goal is under 1,200 kcal');
	await step('higher', 1);
	await expect(note).toBeEmpty();

	// Up to 500 kcal a day more, which is 0.4 kg a week.
	await step('higher', 10);
	await expect(note).toContainText('At 80 kg, up to 0.4 kg a week');

	// Reading about it doesn't lose the pace being tried.
	await note.getByRole('link').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('How fast to lose or gain');
	await page.goBack();
	await expect(slider).toHaveAttribute('aria-valuenow', '0.5');
	await savePart(page);
	await expect(part(page, 'Weight change')).toContainText('+0.5 kg a week');
});

test('the weight change moves by 0.1 kg, and an older 0.25 kg goal is kept until changed', async ({
	page,
	context
}) => {
	await signUp(page);
	await setGoal(page);
	await page.goto(`${GOAL}/weight-change`);
	const lower = page.getByRole('button', { name: '0.1 kg lower' });
	const slider = page.getByRole('slider', { name: 'Weight change per week' });

	await lower.click();
	await lower.click();
	await lower.click();
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.3');
	await expect(page.getByText('-2,310 kcal')).toBeVisible();
	await savePart(page);

	// Goals used to be set in steps of 0.25 kg, which the form can no longer make.
	// The edit isn't queued to sync, so a sync would bring the server's goal back.
	await blockApi(context);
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
	await page.goto(`${GOAL}/weight-change`);
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.25');
	await expect(page.getByText('-1,925 kcal')).toBeVisible();
	await slider.press('ArrowRight');
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.2');
});

test('macro targets that miss 100% say so, and thirds of 100% are saved', async ({ page }) => {
	await signUp(page);
	await setGoal(page);
	await page.goto(`${GOAL}/macros`);
	const target = (macro: string) => page.getByRole('spinbutton', { name: macro, exact: true });
	const error = page.getByText('Macro targets must add up to 100%');

	await target('Carbs').fill('40');
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(error).toBeVisible();

	// The error shows as the field loses focus, before Save is done. Save then puts its values back
	// over anything typed meanwhile, so start again from the saved goal.
	await page.reload();
	await target('Protein').fill('33.3');
	await target('Carbs').fill('33.4');
	await target('Fat').fill('33.3');
	await savePart(page);

	// Its switch turns one macro's target off.
	await page.goto(`${GOAL}/macros`);
	await page.getByRole('switch', { name: 'Fat', exact: true }).click();
	await expect(target('Fat')).toHaveValue('');
	await expect(target('Carbs')).toHaveValue('33.4');
});
