<script lang="ts">
	import { formatNumber } from '#lib/format.js';

	type Props = {
		value: number;
		min: number;
		max: number;
		step: number;
		/** How far apart the labelled ticks are. */
		major: number;
		/** What is measured, and its unit, for screen readers. */
		label: string;
		unit: string;
		ref?: HTMLElement | null;
	};
	let {
		value = $bindable(),
		min,
		max,
		step,
		major,
		label,
		unit,
		ref = $bindable(null)
	}: Props = $props();

	/** Between two ticks. */
	const TICK_PX = 12;

	const ticks = $derived(Math.round((max - min) / step));
	const labels = $derived(
		Array.from(
			{ length: Math.floor(max / major) - Math.ceil(min / major) + 1 },
			(_, i) => (Math.ceil(min / major) + i) * major
		)
	);
	const pxOf = (at: number) => ((at - min) / step) * TICK_PX;

	/** The value at a tick, without the rounding noise of 0.1 + 0.2. */
	const valueAt = (tick: number) =>
		Number((min + Math.max(0, Math.min(ticks, tick)) * step).toFixed(2));

	// Follows a value set elsewhere, such as one typed in. While the ruler itself is moving it is
	// already within half a tick, so this leaves the finger alone.
	$effect(() => {
		const left = pxOf(value);
		if (ref && Math.abs(ref.scrollLeft - left) > TICK_PX / 2) ref.scrollLeft = left;
	});

	function onscroll() {
		if (!ref) return;
		const tick = Math.round(ref.scrollLeft / TICK_PX);
		// A typed 70.3 sits between two ticks and stays until the ruler moves off it.
		if (tick !== Math.round(pxOf(value) / TICK_PX)) value = valueAt(tick);
	}

	function onkeydown(event: KeyboardEvent) {
		const by = {
			ArrowRight: 1,
			ArrowUp: 1,
			ArrowLeft: -1,
			ArrowDown: -1,
			PageUp: 10,
			PageDown: -10
		}[event.key];
		if (by === undefined) return;
		event.preventDefault();
		value = valueAt(Math.round(pxOf(value) / TICK_PX) + by);
	}

	/** A finger scrolls the ruler by itself. A mouse has to drag it. */
	function onpointerdown(event: PointerEvent) {
		if (event.pointerType !== 'mouse' || !ref) return;
		const ruler = ref;
		const start = ruler.scrollLeft + event.clientX;
		ruler.setPointerCapture(event.pointerId);
		const move = (event: PointerEvent) => (ruler.scrollLeft = start - event.clientX);
		ruler.addEventListener('pointermove', move);
		ruler.addEventListener(
			'lostpointercapture',
			() => ruler.removeEventListener('pointermove', move),
			{
				once: true
			}
		);
	}
</script>

<div class="relative min-w-0 border-y">
	<div
		bind:this={ref}
		role="slider"
		tabindex="0"
		aria-label={label}
		aria-valuemin={min}
		aria-valuemax={max}
		aria-valuenow={value}
		aria-valuetext="{formatNumber(value, 1)} {unit}"
		class="no-scrollbar flex h-18 cursor-grab overflow-x-auto overscroll-x-contain mask-x-from-75% outline-none select-none focus-visible:bg-muted active:cursor-grabbing"
		{onscroll}
		{onkeydown}
		{onpointerdown}
	>
		<!-- Half the ruler's width on each side, so both ends reach the needle. -->
		<div class="w-1/2 shrink-0"></div>
		<div class="relative shrink-0" style:width="{ticks * TICK_PX}px">
			<div
				class="absolute top-0 -right-px -left-px h-4 text-muted-foreground"
				style:background="repeating-linear-gradient(90deg, currentColor 0 1.5px, transparent 1.5px {TICK_PX}px)"
			></div>
			{#each labels as at (at)}
				<div
					class="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1.5 text-sm text-muted-foreground tabular-nums"
					style:left="{pxOf(at)}px"
				>
					<span class="h-9 w-0.5 bg-current"></span>
					{formatNumber(at)}
				</div>
			{/each}
		</div>
		<div class="w-1/2 shrink-0"></div>
	</div>
	<!-- The needle. -->
	<div
		class="pointer-events-none absolute top-0 left-1/2 h-10 w-0.75 -translate-x-1/2 rounded-full bg-primary"
	></div>
</div>
