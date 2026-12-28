import type { Page } from '@playwright/test';

/** Opens the chat, agreeing to what it sends the first time. */
export async function openChat(page: Page) {
	await page.goto('/chat');
	const agree = page.getByRole('button', { name: 'Agree and start chatting' });
	await agree.or(page.getByPlaceholder('Tell me what you ate...')).waitFor();
	if (await agree.isVisible()) await agree.click();
}
