import { expect, test, type Locator, type Page } from '@playwright/test';
import { API, signIn, signUp, syncNow } from './support/auth.js';
import { openChat } from './support/chat.js';
import { openGroup } from './support/diary.js';
import { WEB } from './support/env.js';

const CORS = {
	'access-control-allow-origin': WEB,
	'access-control-allow-credentials': 'true',
	'access-control-allow-headers': 'content-type',
	'access-control-allow-methods': 'POST, OPTIONS'
};

// 150 g of yogurt is 98 kcal; 60 g of oats is 222 kcal.
const yogurt = {
	name: 'Greek yogurt',
	quantityG: 150,
	energyKcal_100g: 65,
	carbohydratesG_100g: 4,
	fatG_100g: 0.4,
	proteinsG_100g: 10
};
const oats = {
	name: 'Rolled oats',
	quantityG: 60,
	energyKcal_100g: 370,
	carbohydratesG_100g: 62,
	fatG_100g: 7,
	proteinsG_100g: 13
};

/** The diary day `offset` days from today, as the route spells it. */
const day = (offset = 0) => {
	const date = new Date();
	date.setDate(date.getDate() + offset);
	return date.toLocaleDateString('en-CA');
};

/** Logs a food through the chat, whose reply is a canned food card instead of the model. */
async function logFood(page: Page, food: typeof yogurt) {
	const chunks = [
		{ type: 'start' },
		{ type: 'start-step' },
		{ type: 'tool-input-available', toolCallId: 'f', toolName: 'createFoodEntry', input: food },
		{ type: 'finish-step' },
		{ type: 'finish' }
	];
	await page.unroute(`${API}/api/chat`);
	await page.route(`${API}/api/chat`, (route) => {
		if (route.request().method() === 'OPTIONS')
			return route.fulfill({ status: 204, headers: CORS });
		return route.fulfill({
			status: 200,
			headers: {
				...CORS,
				'content-type': 'text/event-stream',
				'x-vercel-ai-ui-message-stream': 'v1'
			},
			body: [
				...chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`),
				'data: [DONE]\n\n'
			].join('')
		});
	});
	await openChat(page);
	await page.getByPlaceholder('Tell me what you ate...').fill(`I ate ${food.name}`);
	await page.getByRole('button', { name: 'Send' }).click();
	await page.getByRole('button', { name: 'Log', exact: true }).click();
	await page.getByText('Logged').waitFor();
}

/** All recipes. Without a day in the link, recipes are logged today. */
const recipesPath = '/food-diary/recipes';
const ON_RECIPES = /food-diary\/recipes(\?.*)?$/;

/** A recipe's row, in Add food or on All recipes. It opens the recipe to log it. */
const recipeRow = (page: Page, name: string) =>
	page.getByRole('link', { name: new RegExp(`^${name}`) });

/** Opens a recipe's editor from All recipes: its row, then the pencil. */
async function editRecipe(page: Page, name: string) {
	await page.goto(recipesPath);
	await recipeRow(page, name).click();
	await page.getByRole('link', { name: 'Edit recipe' }).click();
	await expect(page).toHaveURL(/\/edit(\?.*)?$/);
}

/**
 * The recipe page's sheet of foods: opens it, runs `pick` with the sheet, and closes it with Done.
 * The recipe behind it names its own buttons the same, so picks look inside the sheet.
 */
async function pickFoods(page: Page, pick: (sheet: Locator) => Promise<unknown>) {
	await page.getByRole('button', { name: 'Add foods' }).click();
	const sheet = page.getByRole('dialog', { name: 'Add foods' });
	await expect(sheet.getByText('Your foods')).toBeVisible();
	await pick(sheet);
	await sheet.getByRole('button', { name: 'Done' }).click();
	await expect(sheet).toHaveCount(0);
}

test('a recipe is created, edited, logged as plain entries, and deleted with undo', async ({
	page
}) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await signUp(page);
	await logFood(page, yogurt);
	await logFood(page, oats);

	// ---- create
	// Without recipes, Add food says what they are and offers the first one.
	await page.goto(`/food-diary/${day()}/add-food`);
	await expect(page.getByText('Foods you eat together, logged in one tap')).toBeVisible();
	await page.getByRole('link', { name: 'Create' }).click();
	await expect(page).toHaveURL(/food-diary\/recipes\/new(\?.*)?$/);

	// An empty recipe can't be saved.
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page.getByText('Required')).toBeVisible();
	await expect(page.getByText('Add at least one food')).toBeVisible();

	await pickFoods(page, async (sheet) => {
		await sheet.getByRole('button', { name: 'Add Greek yogurt to the recipe' }).click();
		await sheet.getByRole('button', { name: 'Add Rolled oats to the recipe' }).click();
		// The same button takes a food out again.
		await sheet.getByRole('button', { name: 'Remove Rolled oats from the recipe' }).click();
		await expect(
			sheet.getByRole('button', { name: 'Add Rolled oats to the recipe' })
		).toHaveAttribute('aria-pressed', 'false');
		await sheet.getByRole('button', { name: 'Add Rolled oats to the recipe' }).click();
	});
	// Each food starts at the amount last logged. The heaviest is first, and each row's ring shows
	// its share of the calories.
	const foods = page.getByRole('button', { name: /^(Greek yogurt|Rolled oats)/ });
	const food = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
	await expect(foods).toHaveText([
		/Rolled oats\s*222\skcal · 60\sg\s*69% of the recipe's calories/,
		/Greek yogurt\s*98\skcal · 150\sg\s*31% of the recipe's calories/
	]);
	await expect(page.getByText('320', { exact: true })).toBeVisible();

	// A row opens to change its amount; 80 g of oats is 296 kcal.
	await food('Rolled oats').click();
	await page.getByLabel('Amount of Rolled oats').fill('80');
	await expect(page.getByText('394', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Done' }).click();
	await expect(page.getByLabel('Amount of Rolled oats')).toBeHidden();

	// A food moves to its new place only once its row closes; 500 g of yogurt is 327 kcal.
	await food('Greek yogurt').click();
	await page.getByLabel('Amount of Greek yogurt').fill('500');
	await expect(foods.first()).toContainText('Rolled oats');
	await page.getByRole('button', { name: 'Done' }).click();
	await expect(foods.first()).toContainText('Greek yogurt');

	await food('Greek yogurt').click();
	await page.getByRole('button', { name: 'Remove Greek yogurt from the recipe' }).click();
	await expect(food('Greek yogurt')).toHaveCount(0);
	await pickFoods(page, (sheet) =>
		sheet.getByRole('button', { name: 'Add Greek yogurt to the recipe' }).click()
	);

	await page.getByLabel('Name').fill('Overnight oats');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page).toHaveURL(ON_RECIPES);
	await expect(recipeRow(page, 'Overnight oats')).toContainText(
		/394\skcal · Rolled oats, Greek yogurt/
	);

	// Names are unique per user.
	await page.getByRole('link', { name: 'Create' }).click();
	await pickFoods(page, (sheet) =>
		sheet.getByRole('button', { name: 'Add Greek yogurt to the recipe' }).click()
	);
	await page.getByLabel('Name').fill('Overnight oats');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page.getByText('You already have a recipe with this name')).toBeVisible();
	await expect(page).toHaveURL(/food-diary\/recipes\/new(\?.*)?$/);

	// ---- edit: rename, and 100 g of oats is 370 kcal
	await editRecipe(page, 'Overnight oats');
	await expect(food('Rolled oats')).toContainText(/80\sg/);
	await page.getByLabel('Name').fill('Oats bowl');
	await food('Rolled oats').click();
	await page.getByLabel('Amount of Rolled oats').fill('100');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page).toHaveURL(ON_RECIPES);
	await expect(recipeRow(page, 'Oats bowl')).toContainText(/468\skcal/);
	await expect(recipeRow(page, 'Overnight oats')).toHaveCount(0);

	// ---- log in one tap: each food becomes its own entry at its saved amount
	await page.goto(`/food-diary/${day(1)}/add-food`);
	await expect(page.getByText('Recipes', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Log Oats bowl' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day(1)}$`));
	await expect(page.getByText('Greek yogurt')).toBeVisible();
	await expect(page.getByText('150 g')).toBeVisible();
	await expect(page.getByText('Rolled oats')).toBeVisible();
	await expect(page.getByText('100 g')).toBeVisible();
	await expect(page.getByText('Oats bowl')).toHaveCount(0);

	// ---- log with portions: one and a half of everything
	await page.goto(`/food-diary/${day(2)}/add-food`);
	await recipeRow(page, 'Oats bowl').click();
	await expect(page).toHaveURL(/food-diary\/recipes\//);
	await page.getByRole('button', { name: 'Half a portion more' }).click();
	await expect(page.getByLabel('Portions')).toHaveValue('1.5');
	await page.getByRole('button', { name: 'Log foods' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day(2)}$`));
	await expect(page.getByText('225 g')).toBeVisible();
	await expect(page.getByText('150 g')).toBeVisible();

	// ---- a logged food is an ordinary entry: changing it leaves the recipe alone
	await page.getByText('Rolled oats').click();
	await expect(page).toHaveURL(/edit-food\//);
	await page.getByLabel('Quantity').fill('120');
	await page.getByRole('button', { name: 'Update entry' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day(2)}$`));
	await expect(page.getByText('120 g')).toBeVisible();

	await editRecipe(page, 'Oats bowl');
	await expect(food('Rolled oats')).toContainText(/100\sg/);

	// ...and changing the recipe leaves logged entries alone.
	await food('Rolled oats').click();
	await page.getByLabel('Amount of Rolled oats').fill('50');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page).toHaveURL(ON_RECIPES);
	await page.goto(`/food-diary/${day(1)}`);
	await openGroup(page, 'No meal');
	await expect(page.getByText('100 g')).toBeVisible();

	// ---- delete, undo, delete again
	await editRecipe(page, 'Oats bowl');
	await page.getByRole('button', { name: 'Delete' }).click();
	await expect(page).toHaveURL(ON_RECIPES);
	await expect(page.getByText('Recipe deleted')).toBeVisible();
	await expect(recipeRow(page, 'Oats bowl')).toHaveCount(0);
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(recipeRow(page, 'Oats bowl')).toBeVisible();

	await editRecipe(page, 'Oats bowl');
	await page.getByRole('button', { name: 'Delete' }).click();
	await expect(page).toHaveURL(ON_RECIPES);
	await expect(page.getByText('No recipes')).toBeVisible();

	// The entries logged from it stay in the diary.
	await page.goto(`/food-diary/${day(1)}`);
	await openGroup(page, 'No meal');
	await expect(page.getByText('Greek yogurt')).toBeVisible();
	await expect(page.getByText('Rolled oats')).toBeVisible();
	await page.goto(`/food-diary/${day(1)}/add-food`);
	await expect(page.getByText('Your foods')).toBeVisible();
	await expect(page.getByRole('link', { name: 'All recipes' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Create' })).toBeVisible();
	expect(errors).toEqual([]);
});

test('a recipe logged from All recipes goes in the meal that was opened', async ({ page }) => {
	await signUp(page);
	await logFood(page, yogurt);
	await page.goto(`/food-diary/${day(1)}`);
	await page.getByRole('link', { name: 'Add food to Dinner' }).click();

	// The meal is kept through creating the recipe and back to the list.
	await page.getByRole('link', { name: 'Create' }).click();
	await pickFoods(page, (sheet) =>
		sheet.getByRole('button', { name: 'Add Greek yogurt to the recipe' }).click()
	);
	await page.getByLabel('Name').fill('Yogurt bowl');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page).toHaveURL(ON_RECIPES);
	await page.getByRole('button', { name: 'Log Yogurt bowl' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day(1)}$`));
	await page.getByRole('link', { name: /^Greek yogurt/ }).click();
	await expect(page.getByRole('combobox', { name: 'Meal', exact: true })).toHaveText('Dinner');

	// The link from Add food keeps the day and meal, and so do the breadcrumbs.
	await page.goto(`/food-diary/${day(1)}`);
	await page.getByRole('link', { name: 'Add food to Dinner' }).click();
	await page.getByRole('link', { name: 'All recipes' }).click();
	await expect(page).toHaveURL(/food-diary\/recipes\?date=.+&meal-id=.+/);
	await recipeRow(page, 'Yogurt bowl').click();
	const trail = page.getByRole('navigation', { name: 'Breadcrumb' });
	await expect(trail.getByRole('listitem')).toHaveText([/Food diary/, /Recipes/, /Yogurt bowl/]);
	await trail.getByRole('link', { name: 'Recipes' }).click();
	await page.getByRole('button', { name: 'Log Yogurt bowl' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day(1)}$`));
});

test('without meals, logging a food or a recipe does not ask for one', async ({ page }) => {
	await signUp(page);
	await logFood(page, yogurt);
	await page.goto(`${recipesPath}/new`);
	await pickFoods(page, (sheet) =>
		sheet.getByRole('button', { name: 'Add Greek yogurt to the recipe' }).click()
	);
	await page.getByLabel('Name').fill('Yogurt bowl');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page).toHaveURL(ON_RECIPES);

	await page.goto('/food-diary/meals');
	const remove = page.getByRole('button', { name: 'Delete meal' });
	await expect(remove).toHaveCount(4);
	for (let left = 3; left >= 0; left--) {
		await remove.first().click();
		await expect(remove).toHaveCount(left);
	}
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(/food-diary\/\d{4}-\d\d-\d\d$/);

	// The time is the field beside the meal, so once it shows, the form is there.
	await page.goto(`/food-diary/${day()}/add-food/manual`);
	await expect(page.getByLabel('Eaten at')).toBeVisible();
	await expect.soft(page.getByRole('combobox')).toHaveCount(0);

	await page.goto(recipesPath);
	await recipeRow(page, 'Yogurt bowl').click();
	await expect(page.getByLabel('Eaten at')).toBeVisible();
	await expect.soft(page.getByRole('combobox')).toHaveCount(0);

	await page.goto(`/food-diary/${day()}/add-food`);
	await expect(recipeRow(page, 'Yogurt bowl')).toBeVisible();
	await expect.soft(page.getByRole('button', { name: 'No meal' })).toHaveCount(0);
});

test('a recipe deleted after it was logged reaches another device, and its entries stay', async ({
	browser
}) => {
	// Waits for the ten-second sync on two devices, which can take longer than the default limit.
	test.slow();
	const first = await browser.newContext();
	const page = await first.newPage();
	const email = await signUp(page);
	await logFood(page, yogurt);

	await page.goto(`${recipesPath}/new`);
	await pickFoods(page, (sheet) =>
		sheet.getByRole('button', { name: 'Add Greek yogurt to the recipe' }).click()
	);
	await page.getByLabel('Name').fill('Yogurt bowl');
	await page.getByRole('button', { name: 'Save recipe' }).click();
	await expect(page).toHaveURL(ON_RECIPES);

	await page.goto(`/food-diary/${day(1)}/add-food`);
	await page.getByRole('button', { name: 'Log Yogurt bowl' }).click();
	await expect(page).toHaveURL(new RegExp(`/food-diary/${day(1)}$`));
	await expect(page.getByText('Greek yogurt')).toBeVisible();

	// The server refuses to delete a recipe an entry still points at, so this checks that the
	// entry is unlinked first.
	await editRecipe(page, 'Yogurt bowl');
	await page.getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByText('No recipes')).toBeVisible();

	const second = await browser.newContext();
	const other = await second.newPage();
	await signIn(other, email);
	await expect(other).toHaveURL(/dashboard/);
	await other.goto(`/food-diary/${day(1)}`);
	await expect(async () => {
		await syncNow(page);
		await syncNow(other);
		await expect(other.getByRole('button', { name: /^No meal/ })).toBeVisible({ timeout: 1000 });
	}).toPass({ timeout: 60_000 });
	await openGroup(other, 'No meal');
	await expect(other.getByText('Greek yogurt')).toBeVisible();
	await other.goto(recipesPath);
	// The entry can arrive a sync before the recipe's deletion does.
	await expect(async () => {
		await syncNow(page);
		await syncNow(other);
		await expect(other.getByText('No recipes')).toBeVisible({ timeout: 1000 });
	}).toPass({ timeout: 60_000 });
	await first.close();
	await second.close();
});
