import type { Page } from '@playwright/test';

/**
 * Lists the interactive elements on screen that can be tapped over less than 44 × 44px, measured
 * outward from the centre. What a scroller cuts off isn't counted against them, since scrolling
 * brings it back. Disabled controls are skipped because they cannot be tapped. When a dialog, sheet or drawer is open only it is checked,
 * since everything behind it is covered.
 */
export async function findSmallTargets(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const selector =
			'a[href],button,input,select,textarea,[role=button],[role=radio],[role=switch],[role=checkbox],[role=tab],[role=menuitem]';
		const overlay = document.querySelector('[role=dialog],[data-slot=drawer-content]');
		const root = overlay ?? document;
		const found: string[] = [];

		for (const element of root.querySelectorAll<HTMLElement>(selector)) {
			const rect = element.getBoundingClientRect();
			const field = element as HTMLInputElement;
			if (rect.width === 0 || rect.height === 0) continue;
			if (rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth)
				continue;
			if (getComputedStyle(element).visibility === 'hidden') continue;
			if (element.closest('[aria-hidden=true],[inert]')) continue;
			if (field.disabled || element.getAttribute('aria-disabled') === 'true') continue;

			const x = rect.left + rect.width / 2;
			const y = rect.top + rect.height / 2;
			// Clipped by a scroller or covered at the centre means it cannot be tapped anyway.
			const centre = document.elementFromPoint(x, y);
			if (!centre || !(element === centre || element.contains(centre))) continue;

			const clip = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
			for (let box = element.parentElement; box; box = box.parentElement) {
				const { overflowX, overflowY } = getComputedStyle(box);
				const edges = box.getBoundingClientRect();
				if (/auto|scroll/.test(overflowY) && box.scrollHeight > box.clientHeight) {
					clip.top = Math.max(clip.top, edges.top);
					clip.bottom = Math.min(clip.bottom, edges.bottom);
				}
				if (/auto|scroll/.test(overflowX) && box.scrollWidth > box.clientWidth) {
					clip.left = Math.max(clip.left, edges.left);
					clip.right = Math.min(clip.right, edges.right);
				}
			}

			let blocker = '';
			/** How far a tap still reaches the element in one direction, up to 44px. */
			const reach = (dx: number, dy: number) => {
				let distance = 0;
				while (distance < 44 && reaches(x + dx * (distance + 1), y + dy * (distance + 1)))
					distance++;
				return distance;
			};
			const reaches = (px: number, py: number) => {
				if (px < clip.left || py < clip.top || px >= clip.right || py >= clip.bottom) return true;
				const hit = document.elementFromPoint(px, py);
				const labelled = field.labels && [...field.labels].some((label) => label.contains(hit));
				const reached = hit && (element === hit || element.contains(hit) || labelled);
				if (!reached && hit)
					blocker = `${hit.tagName.toLowerCase()}${hit.getAttribute('data-slot') ? `[${hit.getAttribute('data-slot')}]` : ''}`;
				return reached;
			};
			// The centre pixel counts too, and half a pixel can be lost to rounding at each end.
			const wide = rect.width >= 44 || reach(-1, 0) + reach(1, 0) >= 42;
			const tall = rect.height >= 44 || reach(0, -1) + reach(0, 1) >= 42;
			if (wide && tall) continue;

			const name = (
				element.getAttribute('aria-label') ||
				element.textContent ||
				element.getAttribute('name') ||
				''
			)
				.trim()
				.slice(0, 30);
			found.push(
				`${element.tagName.toLowerCase()} "${name}" ${Math.round(rect.width)}×${Math.round(rect.height)} (under ${blocker || 'nothing'})`
			);
		}
		return found;
	});
}
