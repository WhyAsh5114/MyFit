import { expect, type Page } from '@playwright/test';

export const GOAL = '/food-diary/goal';

/** A part's card on the goal page. It opens the part's own page. */
export const part = (page: Page, name: 'Body' | 'Activity' | 'Weight change' | 'Macros') =>
	page.getByRole('main').getByRole('link', { name: new RegExp(`^${name}`) });

/** Fills in the Body page, which has to be open. */
export async function fillBody(page: Page) {
	await page.getByLabel('Bodyweight').fill('80');
	await page.getByLabel('Height').fill('180');
	await page.getByLabel('Age').fill('30');
	await page.getByLabel('Body fat').fill('18');
	await page.getByText('Male', { exact: true }).click();
}

/** Saves the open part and waits for the goal page it lands on. */
export async function savePart(page: Page) {
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page).toHaveURL(GOAL);
}

/** Gives the account a calorie goal. */
export async function setGoal(page: Page) {
	await page.goto(`${GOAL}/body`);
	await fillBody(page);
	await savePart(page);
}

/** How many rows of a table this device holds. */
export const countRows = (page: Page, table: string) =>
	page.evaluate(
		(table) =>
			new Promise<number>((resolve, reject) => {
				const open = indexedDB.open('myfit');
				open.onerror = () => reject(open.error);
				open.onsuccess = () => {
					const store = [...open.result.objectStoreNames].find(
						(name) => name.toLowerCase() === table.toLowerCase()
					);
					if (!store) return reject(new Error(`No ${table} store`));
					const count = open.result.transaction(store).objectStore(store).count();
					count.onerror = () => reject(count.error);
					count.onsuccess = () => {
						open.result.close();
						resolve(count.result);
					};
				};
			}),
		table
	);
