import { expect, test, type Page } from '@playwright/test';
import { newEmail, signIn, signUp } from './support/auth.js';
import { countRows, GOAL, part, setGoal } from './support/goal.js';

const DIARY = /food-diary\/\d{4}-\d\d-\d\d$/;

const next = (page: Page) => page.getByRole('button', { name: 'Next' }).click();
const title = (page: Page) => page.getByRole('heading', { level: 1 });

/** Fills in the first step, which has to be open. */
async function aboutYou(page: Page, name = 'E2E User') {
	await page.getByLabel('Name').fill(name);
	await page.getByText('Male', { exact: true }).click();
	await page.getByRole('button', { name: 'Start' }).click();
	await expect(title(page)).toHaveText('Your body');
}

/** Types a measure on the Body step, once its tile is open. */
async function type(page: Page, measure: 'Weight' | 'Height' | 'Age', value: string) {
	const input = page.getByRole('textbox', { name: measure });
	await input.fill(value);
	await input.press('Enter');
}

/** 80 kg, 180 cm and 30 years, which burn 1,854 kcal at rest. */
async function fillMeasures(page: Page) {
	await type(page, 'Weight', '80');
	await next(page);
	await type(page, 'Height', '180');
	await next(page);
	await type(page, 'Age', '30');
	await expect(page.getByText('1,854')).toBeVisible();
	await next(page);
	await expect(title(page)).toHaveText('Activity');
}

test('a new user sets up a goal in five steps and lands on the diary', async ({ page }) => {
	await signIn(page, newEmail());
	await expect(page).toHaveURL(/onboarding$/);

	// Neither is filled in for them.
	await page.getByRole('button', { name: 'Start' }).click();
	await expect(page.getByText('Required', { exact: true })).toBeVisible();
	await aboutYou(page);
	await fillMeasures(page);

	await page.getByText('A fixed amount').click();
	await expect(page.getByText('2,054')).toBeVisible();
	await next(page);

	await expect(title(page)).toHaveText('Weight change');
	await page.getByText('Lose', { exact: true }).click();
	await expect(page.getByRole('img', { name: 'About 76.4 kg in 12 weeks' })).toBeVisible();
	await expect(page.getByRole('main').getByRole('status')).toBeEmpty();
	await next(page);

	await page.getByText('Balanced').click();
	await page.getByRole('button', { name: 'Open diary' }).click();
	await expect(page).toHaveURL(DIARY);
	// 1,854 at rest + 200 for activity − 330 for −0.3 kg a week. The activity is logged by day.
	await expect(page.getByText('kcal left')).toBeVisible();
	// The steps are gone from the history, so Back doesn't return to one.
	await page.goBack();
	await expect(page).not.toHaveURL(/onboarding/);
	await page.goto(GOAL);
	await expect(part(page, 'Body')).toContainText('80 kg · 180 cm');
	await expect(part(page, 'Activity')).toContainText('+200 kcal');
	await expect(part(page, 'Weight change')).toContainText('−0.3 kg a week');
	await expect(part(page, 'Macros')).toContainText('C 45% · F 30% · P 25%');
});

test('every measure is shown before the body is saved', async ({ page }) => {
	await signIn(page, newEmail());
	await aboutYou(page);

	// Next goes to the measures not seen yet, so none is saved at its starting value by accident.
	await next(page);
	await expect(page.getByRole('slider', { name: 'Height' })).toBeFocused();
	await next(page);
	const age = page.getByRole('slider', { name: 'Age' });
	await expect(age).toHaveAttribute('aria-valuenow', '30');
	await page.keyboard.press('ArrowRight');
	await expect(age).toHaveAttribute('aria-valuenow', '31');
	expect(await countRows(page, 'macroMetrics')).toBe(0);
	await next(page);
	await expect(title(page)).toHaveText('Activity');
	expect(await countRows(page, 'macroMetrics')).toBe(1);
});

test('the ruler can be dragged, and changing the unit keeps the weight', async ({ page }) => {
	await signIn(page, newEmail());
	await aboutYou(page);
	const ruler = page.getByRole('slider', { name: 'Weight' });
	await expect(ruler).toHaveAttribute('aria-valuenow', '70');

	const box = (await ruler.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + 20);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2 - 48, box.y + 20, { steps: 4 });
	await page.mouse.up();
	// Four ticks of 0.5 kg.
	await expect(ruler).toHaveAttribute('aria-valuenow', '72');

	await page.getByRole('radio', { name: 'lb' }).click();
	await expect(ruler).toHaveAttribute('aria-valuenow', '159');
	await page.getByRole('radio', { name: 'kg' }).click();
	await expect(ruler).toHaveAttribute('aria-valuenow', '72');
	// A value between two ticks stays as typed.
	await type(page, 'Weight', '72.3');
	await expect(ruler).toHaveAttribute('aria-valuenow', '72.3');
});

test('on a small phone each step opens at the top with Next in view', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await signIn(page, newEmail());
	await aboutYou(page);
	await fillMeasures(page);
	await page.getByText('Steps from my phone').scrollIntoViewIfNeeded();
	await page.getByText('Only what I log').click();
	await next(page);
	await expect(title(page)).toHaveText('Weight change');
	await expect(title(page)).toBeInViewport({ ratio: 1 });
	await expect(page.getByRole('button', { name: 'Next' })).toBeInViewport({ ratio: 1 });
});

test('Skip the rest keeps what is done and uses the defaults for the others', async ({ page }) => {
	await signIn(page, newEmail());
	await aboutYou(page);
	await fillMeasures(page);
	await page.getByText('A fixed amount').click();
	await page.getByRole('button', { name: 'Skip the rest' }).click();
	await expect(page).toHaveURL(DIARY);
	await page.goto(GOAL);
	await expect(part(page, 'Activity')).toContainText('+200 kcal');
	await expect(part(page, 'Weight change')).toContainText('Stay the same');
	await expect(part(page, 'Macros')).toContainText('C 30% · F 30% · P 40%');
});

test('Skip the rest leaves even when the choice on screen cannot be saved', async ({ page }) => {
	await signIn(page, newEmail());
	await aboutYou(page);
	await fillMeasures(page);
	// A browser has no health data to read steps from.
	await page.getByText('Steps from my phone').click();
	await next(page);
	await expect(page.getByRole('alert')).toHaveText('Choose another option to continue.');
	await page.getByRole('button', { name: 'Skip the rest' }).click();
	await expect(page).toHaveURL(DIARY);
	await page.goto(GOAL);
	await expect(part(page, 'Activity')).toContainText('Only what I log');
});

test('Back and the docs keep the answers, and a reload keeps the finished steps', async ({
	page
}) => {
	await signIn(page, newEmail());
	await aboutYou(page);
	await fillMeasures(page);
	await page.getByText('A fixed amount').click();
	await next(page);
	for (let i = 0; i < 9; i++) await page.getByRole('button', { name: '0.1 kg lower' }).click();
	const slider = page.getByRole('slider', { name: 'Weight change per week' });

	await page.getByRole('main').getByRole('status').getByRole('link').click();
	await expect(title(page)).toHaveText('How fast to lose or gain');
	await page.goBack();
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.9');

	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page.getByRole('radio', { name: /A fixed amount/ })).toBeChecked();
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page.getByRole('slider', { name: 'Weight' })).toHaveAttribute('aria-valuenow', '80');
	// Going forward again doesn't bring back an older answer.
	await next(page);
	await expect(page.getByRole('radio', { name: /A fixed amount/ })).toBeChecked();
	await next(page);
	await expect(slider).toHaveAttribute('aria-valuenow', '-0.9');

	await page.reload();
	await expect(title(page)).toHaveText('Weight change');
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page.getByRole('radio', { name: /A fixed amount/ })).toBeChecked();
});

test('a step opened before the first one is done goes back to it', async ({ page }) => {
	await signUp(page);
	await page.goto('/onboarding/body');
	await expect(page).toHaveURL(/onboarding$/);
	await expect(page.getByLabel('Name')).toHaveValue('E2E User');
});

/** Opens onboarding again from Settings. */
async function redo(page: Page) {
	await page.goto('/settings');
	await page.getByRole('main').getByRole('link', { name: 'Start' }).click();
	await expect(title(page)).toHaveText("Let's set your calorie goal");
}

test('Settings runs onboarding again from the saved goal', async ({ page }) => {
	await signUp(page);
	await setGoal(page);
	await redo(page);
	await expect(page.getByLabel('Name')).toHaveValue('E2E User');
	await expect(page.getByRole('radio', { name: 'Male', exact: true })).toBeChecked();

	// Back leaves without changing anything.
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page).toHaveURL(/settings$/);
	expect(await countRows(page, 'macroMetrics')).toBe(1);

	await redo(page);
	await page.getByRole('button', { name: 'Start' }).click();
	await type(page, 'Weight', '75');
	// A reload on a later step still knows the way back to Settings.
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(title(page)).toHaveText('Activity');
	await page.reload();
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page.getByRole('slider', { name: 'Weight' })).toHaveAttribute('aria-valuenow', '75');

	// Skip the rest keeps the change on screen, even on the Body step.
	await type(page, 'Weight', '74');
	await page.getByRole('button', { name: 'Skip the rest' }).click();
	await expect(page).toHaveURL(DIARY);
	await page.goto(GOAL);
	await expect(part(page, 'Body')).toContainText('74 kg · 180 cm');
});

test('Back from the diary skips the finished steps and returns to Settings', async ({ page }) => {
	await signUp(page);
	await setGoal(page);
	await redo(page);
	await page.getByRole('button', { name: 'Start' }).click();
	await next(page);
	await expect(title(page)).toHaveText('Activity');
	await next(page);
	await expect(title(page)).toHaveText('Weight change');
	// A visit to the docs and a step back don't throw off the count.
	for (let i = 0; i < 9; i++) await page.getByRole('button', { name: '0.1 kg lower' }).click();
	await page.getByRole('main').getByRole('status').getByRole('link').click();
	await expect(title(page)).toHaveText('How fast to lose or gain');
	await page.goBack();
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(title(page)).toHaveText('Activity');
	await next(page);
	await next(page);
	await page.getByRole('button', { name: 'Open diary' }).click();
	await expect(page).toHaveURL(DIARY);
	await page.goBack();
	await expect(page).toHaveURL(/settings$/);
	await expect(page.getByText('Goal setup')).toBeVisible();
});

test('running onboarding again does not bring back deleted meals', async ({ page }) => {
	await signUp(page);
	await page.goto('/food-diary/meals');
	const remove = page.getByRole('button', { name: 'Delete meal' });
	for (let left = 4; left > 0; left--) {
		await expect(remove).toHaveCount(left);
		await remove.first().click();
	}
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(DIARY);
	await redo(page);
	// Without a goal yet, there is still nothing to skip to.
	await page.getByRole('button', { name: 'Set up later' }).click();
	await expect(page).toHaveURL(DIARY);
	await page.goto('/food-diary/meals');
	await expect(page.getByText('No meals')).toBeVisible();
});
