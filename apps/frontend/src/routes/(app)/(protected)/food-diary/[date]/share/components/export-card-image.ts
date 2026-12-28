import { Capacitor } from '@capacitor/core';
import { domToBlob } from 'modern-screenshot';
import { m } from '#lib/paraglide/messages.js';
import { downloadBlob, hasNativeShare, shareNatively } from '#lib/services/share-file.js';
import { CARD_HEIGHT, CARD_WIDTH, EXPORT_SCALE, type ShareFormat } from './share-types.js';

/** Android WebView ignores `<a download>` on `blob:` URLs; native uses the share sheet instead. */
export const canSaveImage = () => !Capacitor.isNativePlatform();

/** True on web (share or download fallback) and on native builds that include Filesystem + Share. */
export const canShareImage = () => !Capacitor.isNativePlatform() || hasNativeShare();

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

/**
 * Shares via the native share sheet on Android and iOS. On web, uses the Web Share API when file
 * sharing is supported and otherwise downloads the PNG.
 */
export async function shareImageBlob(blob: Blob, filename: string): Promise<'shared' | 'saved'> {
	if (Capacitor.isNativePlatform()) {
		await shareNatively(blob, filename);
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
