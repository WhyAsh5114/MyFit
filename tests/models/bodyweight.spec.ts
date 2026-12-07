import { PrismaClient } from '@prisma/client';
import { test, expect } from '../fixtures';

const prisma = new PrismaClient();
const DAY_IN_MS = 24 * 60 * 60 * 1000;

async function seedWorkouts(userId: string, entries: { daysAgo: number; userBodyweight: number }[]) {
	const now = Date.now();
	for (const entry of entries) {
		const startedAt = new Date(now - entry.daysAgo * DAY_IN_MS);
		await prisma.workout.create({
			data: {
				userId,
				userBodyweight: entry.userBodyweight,
				startedAt,
				endedAt: new Date(startedAt.getTime() + 60 * 60 * 1000)
			}
		});
	}
}

test('shows an empty state when no bodyweight was logged', async ({ page }) => {
	await page.goto('/bodyweight');
	await expect(page.getByRole('main')).toContainText('No bodyweight data yet');
	await expect(page.getByRole('link', { name: 'Go to workouts' })).toBeVisible();
});

test('shows current weight, change and weekly rate over the timeframe', async ({ page, userData }) => {
	await seedWorkouts(userData.userId, [
		{ daysAgo: 14, userBodyweight: 82 },
		{ daysAgo: 7, userBodyweight: 81 },
		{ daysAgo: 0, userBodyweight: 80 }
	]);

	await page.goto('/bodyweight');

	// Current weight and its last-logged date.
	await expect(page.getByText('80', { exact: true })).toBeVisible();
	await expect(page.getByRole('main')).toContainText('Last logged');
	// Change between the first and last measurement in the default 90 days range.
	await expect(page.getByText('-2.0', { exact: true })).toBeVisible();
	// Least-squares weekly rate (asserted loosely: seeded days can span a DST shift).
	await expect(page.getByText(/-\d+\.\d{2}/)).toBeVisible();
	await expect(page.locator('canvas')).toBeVisible();
});

test('handles a timeframe without measurements', async ({ page, userData }) => {
	await seedWorkouts(userData.userId, [{ daysAgo: 200, userBodyweight: 84 }]);

	await page.goto('/bodyweight');

	await expect(page.getByRole('main')).toContainText('No measurements in this timeframe');
	// The latest measurement is still shown as current, indicators need two measurements.
	await expect(page.getByText('84', { exact: true })).toBeVisible();
	await expect(page.getByText('—', { exact: true })).toHaveCount(2);

	await page.getByRole('button', { name: 'All' }).click();
	await expect(page.getByRole('main')).toContainText('Bodyweight trend');
	await expect(page.locator('canvas')).toBeVisible();
});

test('prefills the workout start bodyweight from the last logged workout', async ({ page, userData }) => {
	await seedWorkouts(userData.userId, [
		{ daysAgo: 14, userBodyweight: 82 },
		{ daysAgo: 0, userBodyweight: 80.5 }
	]);

	await page.goto('/workouts');
	await page.getByLabel('create-workout').click();

	// Without an active mesocycle, the start page falls back to the latest logged bodyweight.
	await expect(page.getByLabel('Bodyweight')).toHaveValue('80.5');
});
