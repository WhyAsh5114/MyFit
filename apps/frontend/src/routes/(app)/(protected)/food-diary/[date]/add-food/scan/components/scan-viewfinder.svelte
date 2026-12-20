<!-- Corner brackets and a sweeping line over the camera, to show where to hold the barcode. -->
<svg
	class="pointer-events-none absolute top-[calc(50%+36px)] left-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2"
	viewBox="0 0 200 200"
	xmlns="http://www.w3.org/2000/svg"
	aria-hidden="true"
>
	<g stroke="currentColor" stroke-width="2" fill="none" class="text-foreground">
		<path d="M 20 40 L 20 60 M 20 40 L 45 40"></path>
		<path d="M 180 40 L 180 60 M 180 40 L 155 40"></path>
		<path d="M 20 160 L 20 140 M 20 160 L 45 160"></path>
		<path d="M 180 160 L 180 140 M 180 160 L 155 160"></path>
	</g>
	<line
		x1="20"
		y1="100"
		x2="180"
		y2="100"
		stroke="currentColor"
		stroke-width="2"
		class="scan-line text-primary"
		opacity="0.6"
	/>
</svg>

<style>
	@keyframes scan {
		0% {
			transform: translateY(-80px);
			opacity: 0;
		}
		50% {
			opacity: 1;
		}
		100% {
			transform: translateY(80px);
			opacity: 0;
		}
	}
	.scan-line {
		animation: scan 2s infinite;
	}
</style>
