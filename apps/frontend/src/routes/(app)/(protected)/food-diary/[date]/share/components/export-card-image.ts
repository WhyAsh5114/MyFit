import { domToBlob } from 'modern-screenshot';
import { m } from '#lib/paraglide/messages.js';
import { CARD_HEIGHT, CARD_WIDTH, EXPORT_SCALE, type ShareFormat } from './share-types.js';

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

/** Shares through the native OS share sheet when file sharing is supported; otherwise downloads the PNG. */
export async function shareImageBlob(blob: Blob, filename: string): Promise<'shared' | 'saved'> {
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
