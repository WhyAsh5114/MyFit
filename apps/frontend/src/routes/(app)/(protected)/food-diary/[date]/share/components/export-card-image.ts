import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { domToBlob } from 'modern-screenshot';
import { m } from '#lib/paraglide/messages.js';
import { CARD_HEIGHT, CARD_WIDTH, EXPORT_SCALE, type ShareFormat } from './share-types.js';

/**
 * Both plugins have web stubs, so check for a native shell as well as plugin availability
 * in case a newer web bundle runs inside an older app binary.
 */
const hasNativeShare = () =>
	Capacitor.isNativePlatform() &&
	Capacitor.isPluginAvailable('Filesystem') &&
	Capacitor.isPluginAvailable('Share');

/** Android WebView ignores `<a download>` on `blob:` URLs; native uses the share sheet instead. */
export const canSaveImage = () => !Capacitor.isNativePlatform();

/** True on web (share or download fallback) and on native builds that include Filesystem + Share. */
export const canShareImage = () => !Capacitor.isNativePlatform() || hasNativeShare();

export function isShareCanceled(error: unknown): boolean {
	if (error instanceof DOMException && error.name === 'AbortError') return true;
	if (error instanceof Error && /cancel/i.test(error.message)) return true;
	if (typeof error === 'object' && error !== null && 'message' in error) {
		return typeof error.message === 'string' && /cancel/i.test(error.message);
	}
	return false;
}

/**
 * Captures the live fixed-size `share-card.svelte` `<article>` element directly at 3× scale
 * (`1080×1350` for `4:5`, `1080×1920` for `9:16`), keeping preview and export identical.
 */
export async function exportCardToPng(element: HTMLElement, format: ShareFormat): Promise<Blob> {
	await document.fonts.ready;
	const blob = await domToBlob(element, {
		type: 'image/png',
		width: CARD_WIDTH,
		height: CARD_HEIGHT[format],
		scale: EXPORT_SCALE,
		style: {
			transform: 'none',
			transformOrigin: 'top left'
		}
	});
	if (!blob) throw new Error('Failed to encode PNG');
	return blob;
}

function blobToBase64(blob: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = reader.result;
			if (typeof result !== 'string') return reject(new Error('Failed to read image data'));
			const comma = result.indexOf(',');
			resolve(comma >= 0 ? result.slice(comma + 1) : result);
		};
		reader.onerror = () => reject(reader.error ?? new Error('Failed to read image data'));
		reader.readAsDataURL(blob);
	});
}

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
 * Shares via the native Capacitor sheet on Android/iOS (writing to Cache, which FileProvider
 * serves on Android and UIActivityViewController reads on iOS). On web, uses the Web Share API
 * when file sharing is supported and otherwise downloads the PNG.
 */
export async function shareImageBlob(blob: Blob, filename: string): Promise<'shared' | 'saved'> {
	if (Capacitor.isNativePlatform()) {
		if (!hasNativeShare()) throw new Error('Native share plugin unavailable');
		const data = await blobToBase64(blob);
		const saved = await Filesystem.writeFile({
			path: filename,
			data,
			directory: Directory.Cache
		});
		// Omit `text` on native so iOS/Android receive only the image file item (works better with Save Image / Stories).
		await Share.share({
			files: [saved.uri],
			title: m['app.name']()
		});
		return 'shared';
	}

	const file = new File([blob], filename, { type: 'image/png' });
	if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
		await navigator.share({
			files: [file],
			title: m['app.name'](),
			text: m['foodDiary.share.shareText']()
		});
		return 'shared';
	}
	downloadBlob(blob, filename);
	return 'saved';
}
