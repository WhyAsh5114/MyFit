import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { m } from '#lib/paraglide/messages.js';

/** Where a shared file waits for the app that receives it. Logging out empties it. */
const SHARED_FOLDER = 'shared';

/**
 * Both plugins have web stubs, so check for a native shell as well as plugin availability
 * in case a newer web bundle runs inside an older app binary.
 */
export const hasNativeShare = () =>
	Capacitor.isNativePlatform() &&
	Capacitor.isPluginAvailable('Filesystem') &&
	Capacitor.isPluginAvailable('Share');

export function isShareCanceled(error: unknown): boolean {
	if (error instanceof DOMException && error.name === 'AbortError') return true;
	if (error instanceof Error && /cancel/i.test(error.message)) return true;
	if (typeof error === 'object' && error !== null && 'message' in error) {
		return typeof error.message === 'string' && /cancel/i.test(error.message);
	}
	return false;
}

function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = reader.result;
			if (typeof result !== 'string') return reject(new Error('Failed to read file data'));
			const comma = result.indexOf(',');
			resolve(comma >= 0 ? result.slice(comma + 1) : result);
		};
		reader.onerror = () => reject(reader.error ?? new Error('Failed to read file data'));
		reader.readAsDataURL(blob);
	});
}

/** Saves a file through the browser. Android WebView ignores this for `blob:` URLs. */
export function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Opens the phone's share sheet with a file, which can also save it. The file is written to Cache,
 * which FileProvider serves on Android and UIActivityViewController reads on iOS.
 */
export async function shareNatively(blob: Blob, filename: string) {
	if (!hasNativeShare()) throw new Error('Native share plugin unavailable');
	const saved = await Filesystem.writeFile({
		path: `${SHARED_FOLDER}/${filename}`,
		data: await blobToBase64(blob),
		directory: Directory.Cache,
		recursive: true
	});
	// No `text`, so iOS and Android receive only the file (works better with Save Image / Stories).
	await Share.share({ files: [saved.uri], title: m['app.name']() });
}

/** Deletes the files left from sharing, which hold the user's data. */
export async function clearSharedFiles() {
	if (!hasNativeShare()) return;
	// Fails when nothing was shared, because the folder doesn't exist.
	await Filesystem.rmdir({
		path: SHARED_FOLDER,
		directory: Directory.Cache,
		recursive: true
	}).catch(() => {});
}
