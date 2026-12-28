import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { signUp } from './support/auth.js';

test('a backup downloads as a file with the account in it', async ({ page }) => {
	const email = await signUp(page);
	await page.goto('/settings');

	const downloading = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Save backup' }).click();
	const download = await downloading;

	expect(download.suggestedFilename()).toMatch(/^myfit-backup-\d{4}-\d{2}-\d{2}\.json$/);
	const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
	expect(backup.data.user).toMatchObject([{ email, name: 'E2E User' }]);
});
