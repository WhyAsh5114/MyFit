import { expect, type Page } from '@playwright/test';

/** The diary day `offset` days from today, as the route spells it. */
export const day = (offset = 0) => {
	const date = new Date();
	date.setDate(date.getDate() + offset);
	return date.toLocaleDateString('en-CA');
};

/** Opens a meal, or Activity, in the open diary. It must have entries. */
export async function openGroup(page: Page, name: string) {
	const header = page.getByRole('button', { name: new RegExp(`^${name}`) });
	if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
	await expect(header).toHaveAttribute('aria-expanded', 'true');
}

/**
 * Gives the account a past: food at noon on each day, by its offset from today, and the body its
 * goal needs from before the first of them (80 kg, 180 cm, 30, male). It writes to IndexedDB
 * itself, because the app sets a goal from today on. The app has to be open; reload it to see them.
 */
export const seedHistory = (
	page: Page,
	days: { offset: number; kcal: number }[],
	weeklyCaloricChange: number
) =>
	page.evaluate(
		({ days, weeklyCaloricChange }) =>
			new Promise<void>((resolve, reject) => {
				const open = indexedDB.open('myfit');
				open.onerror = () => reject(open.error);
				open.onsuccess = () => {
					const db = open.result;
					const store = (table: string) =>
						[...db.objectStoreNames].find((name) => name.toLowerCase() === table.toLowerCase())!;
					const [user, foodEntry, macroMetrics, macroTargets] = [
						'User',
						'FoodEntry',
						'MacroMetrics',
						'MacroTargets'
					].map(store);
					const tx = db.transaction([user, foodEntry, macroMetrics, macroTargets], 'readwrite');
					tx.onerror = () => reject(tx.error);
					tx.oncomplete = () => {
						db.close();
						resolve();
					};
					const users = tx.objectStore(user).getAll();
					users.onsuccess = () => {
						const userId = users.result[0].id as string;
						const noon = (offset: number) => {
							const date = new Date();
							date.setDate(date.getDate() + offset);
							date.setHours(12, 0, 0, 0);
							return date;
						};
						for (const { offset, kcal } of days) {
							tx.objectStore(foodEntry).put({
								id: crypto.randomUUID(),
								userId,
								eatenAt: noon(offset),
								productName: 'Rice bowl',
								brands: null,
								preferredUnit: 'g',
								servingQuantity: null,
								servingSize: null,
								quantityG: 500,
								mealId: null,
								recipeId: null,
								energyKcal_100g: kcal / 5,
								carbohydratesG_100g: (kcal / 5) * 0.12,
								fatG_100g: (kcal / 5) * 0.03,
								proteinsG_100g: (kcal / 5) * 0.06
							});
						}
						const effectiveFrom = noon(-400);
						tx.objectStore(macroMetrics).put({
							id: crypto.randomUUID(),
							userId,
							effectiveFrom,
							bodyweight: 80,
							bodyweightUnit: 'kg',
							height: 180,
							heightUnit: 'cm',
							bodyFatPercentage: null,
							age: 30,
							gender: 'Male'
						});
						tx.objectStore(macroTargets).put({
							id: crypto.randomUUID(),
							userId,
							effectiveFrom,
							carbsG: 45,
							fatG: 25,
							proteinG: 30,
							quantifier: 'Percentage',
							weeklyCaloricChange
						});
					};
				};
			}),
		{ days, weeklyCaloricChange }
	);
