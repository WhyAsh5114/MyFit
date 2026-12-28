import { expect, test, type Page } from '@playwright/test';
import { blockApi, localAccount, signIn, signUp, unblockApi } from './support/auth.js';

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Delete your account?' });

async function openDialog(page: Page) {
	await page.goto('/settings');
	await page.getByRole('button', { name: 'Delete', exact: true }).click();
	await expect(dialog(page)).toBeVisible();
}

test('deleting the account removes it from the device and the server', async ({ page }) => {
	const email = await signUp(page);

	await openDialog(page);
	await dialog(page).getByRole('button', { name: 'Delete account' }).click();

	await expect(page).toHaveURL(/\/login/);
	await expect(page.getByText('Your account was deleted.')).toBeVisible();
	expect((await localAccount(page)).users).toBe(0);

	// The same email starts over as a new account, which onboarding asks for a name.
	await signIn(page, email);
	await expect(page.getByLabel('Name')).toBeVisible();
	await expect(page.getByLabel('Name')).toHaveValue('');
});

test('a delete that fails keeps the account, and trying again finishes it', async ({
	page,
	context
}) => {
	await signUp(page);
	await openDialog(page);

	await blockApi(context);
	await dialog(page).getByRole('button', { name: 'Delete account' }).click();
	await expect(dialog(page).getByRole('alert')).toHaveText(
		"Couldn't delete your account. Check your connection and try again."
	);
	expect((await localAccount(page)).users).toBe(1);

	await unblockApi(context);
	await dialog(page).getByRole('button', { name: 'Delete account' }).click();
	await expect(page).toHaveURL(/\/login/);
	expect((await localAccount(page)).users).toBe(0);
});
