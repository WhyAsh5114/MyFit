/// <reference types="node" />

/**
 * Logging utilities for the seed script
 */

import chalk from 'chalk';

/** Return to the start of the line and clear it, so a message replaces the progress line. */
const CLEAR_LINE = '\r\x1b[K';

function log(message: string): void {
	if (process.stdout.isTTY) process.stdout.write(CLEAR_LINE);
	const timestamp = new Date().toLocaleTimeString();
	console.log(`${chalk.bold.gray(`[${timestamp}`)}${chalk.gray(`]`)} ${message}`);
}

export function logSuccess(message: string): void {
	log(chalk.green(`✓ ${message}`));
}

export function logWarning(message: string): void {
	log(chalk.yellow(`⚠ ${message}`));
}

export function logInfo(message: string): void {
	log(chalk.cyan(`ℹ ${message}`));
}

export function logError(message: string): void {
	log(chalk.red(`✗ ${message}`));
}

function formatSeconds(exactSeconds: number): string {
	const seconds = Math.round(exactSeconds);
	if (seconds < 60) return `${seconds}s`;
	if (seconds < 3600) {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
	}
	const hours = Math.floor(seconds / 3600);
	const mins = Math.round((seconds % 3600) / 60);
	return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

let lastProgressAt = 0;

/**
 * Show progress on one updating line in a terminal. Container logs only show finished
 * lines, so there it prints a new line every 10 seconds. The last update always shows.
 */
function logProgress(message: string, done = false): void {
	const interval = process.stdout.isTTY ? 500 : 10_000;
	if (!done && Date.now() - lastProgressAt < interval) return;
	lastProgressAt = Date.now();
	if (process.stdout.isTTY) process.stdout.write(CLEAR_LINE + chalk.blue(message));
	else log(chalk.blue(message));
}

export function logProgressWithETA(
	rows: number,
	bytesRead: number,
	totalBytes: number,
	speedMBps: string,
	remainingSeconds: number
): void {
	const percentage = ((bytesRead / totalBytes) * 100).toFixed(1);
	logProgress(
		`◇ Processed ${rows.toLocaleString()} rows | ${percentage}% | Speed: ${speedMBps} MB/s | ETA: ${formatSeconds(remainingSeconds)}`
	);
}

/** `totalBytes` is 0 when the server doesn't say how large the file is. */
export function logDownloadProgress(
	bytes: number,
	totalBytes: number,
	elapsedSeconds: number
): void {
	const megabytes = (value: number) => (value / 1024 / 1024).toFixed(2);
	const bytesPerSecond = bytes / Math.max(elapsedSeconds, 0.001);
	const speed = `Speed: ${megabytes(bytesPerSecond)} MB/s`;
	if (totalBytes === 0) {
		logProgress(`⬇ Downloaded ${megabytes(bytes)} MB | ${speed}`);
		return;
	}
	const percentage = ((bytes / totalBytes) * 100).toFixed(1);
	const remaining = formatSeconds((totalBytes - bytes) / bytesPerSecond);
	logProgress(
		`⬇ Downloaded ${megabytes(bytes)} MB / ${megabytes(totalBytes)} MB (${percentage}%) | ${speed} | ETA: ${remaining}`,
		bytes === totalBytes
	);
}

export function logBanner(title: string): void {
	console.log();
	console.log(chalk.cyan.bold('╔════════════════════════════════════════╗'));
	console.log(chalk.cyan.bold(`║   ${title.padEnd(34)}   ║`));
	console.log(chalk.cyan.bold('╚════════════════════════════════════════╝'));
	console.log();
}

export function logSuccessBanner(title: string): void {
	console.log();
	console.log(chalk.green.bold('╔════════════════════════════════════════╗'));
	console.log(chalk.green.bold(`║   ${title.padEnd(34)}   ║`));
	console.log(chalk.green.bold('╚════════════════════════════════════════╝'));
	console.log();
}
