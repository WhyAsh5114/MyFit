<script lang="ts">
	import { Capacitor } from '@capacitor/core';
	import { prefersReducedMotion } from 'svelte/motion';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.webp';
	// An Unsplash photo (free to use, no attribution needed), bundled so it works offline.
	import loginFood from '#lib/assets/login-food.webp';
	import Button from '#lib/components/ui/button/button.svelte';
	import { formatNumber } from '#lib/format.js';
	import * as m from '#lib/paraglide/messages.js';
	import BreakfastDemo from './components/breakfast-demo.svelte';
	import ChatPreview from './components/chat-preview.svelte';
	import InstallSteps from './components/install-steps.svelte';
	import CalorieGaugePreview from './components/calorie-gauge-preview.svelte';

	const SAMPLE_DAY = {
		consumed: 1488,
		target: 2100,
		carbsG: 168,
		fatG: 46,
		proteinG: 118
	} as const;

	const entrance =
		'motion-safe:data-[pending]:opacity-0 motion-safe:duration-300 motion-safe:ease-out focus-within:transition-none';

	function revealOnce(section: HTMLElement) {
		if (!('IntersectionObserver' in window) || prefersReducedMotion.current) return;
		const inset = Math.min(window.innerHeight * 0.25, 220);
		if (section.getBoundingClientRect().top <= window.innerHeight - inset) return;

		section.dataset.pending = '';
		function reveal() {
			delete section.dataset.pending;
			observer.disconnect();
			section.removeEventListener('focusin', reveal);
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) reveal();
			},
			{ rootMargin: `0px 0px -${inset}px 0px` }
		);
		section.addEventListener('focusin', reveal);
		observer.observe(section);
		return reveal;
	}
</script>

<div
	class="flex min-h-svh flex-col bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
>
	<!-- Split hero: mirrors /login with monochrome food photography and a frameless gauge on the scrim. -->
	<section class="grid border-b lg:grid-cols-2">
		<div
			class="relative order-2 flex min-h-72 items-end overflow-hidden border-t bg-muted p-5 pt-28 sm:min-h-88 sm:p-7 lg:order-1 lg:min-h-[clamp(36rem,84svh,56rem)] lg:border-t-0 lg:border-r lg:p-10"
		>
			<img
				src={loginFood}
				alt={m['login.imageAlt']()}
				class="absolute inset-0 h-full w-full object-cover opacity-90 dark:opacity-100 dark:brightness-60 dark:contrast-105"
			/>
			<div
				class="dark pointer-events-none absolute inset-0 bg-linear-to-t from-background/95 via-background/80 via-24% to-transparent to-70% dark:from-background/90 dark:via-background/35 dark:via-50% dark:to-100%"
			></div>

			<!-- Scoped `dark` keeps token contrast crisp over the dark photo scrim in both app themes. -->
			<div class="dark relative z-10 flex flex-wrap items-center gap-4 text-foreground sm:gap-5">
				<CalorieGaugePreview
					consumed={SAMPLE_DAY.consumed}
					target={SAMPLE_DAY.target}
					carbsG={SAMPLE_DAY.carbsG}
					fatG={SAMPLE_DAY.fatG}
					proteinG={SAMPLE_DAY.proteinG}
				/>
				<div class="flex flex-col gap-1">
					<span class="label-mono">{m['foodDiary.headerToday']()}</span>
					<p class="text-base font-medium tabular-nums sm:text-lg">
						{m['home.previewCalories']({
							amount: formatNumber(SAMPLE_DAY.consumed),
							target: formatNumber(SAMPLE_DAY.target)
						})}
					</p>
					<div class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-medium tabular-nums sm:text-sm">
						<span class="text-chart-carbs">
							{m['home.previewCarbs']({ amount: formatNumber(SAMPLE_DAY.carbsG) })}
						</span>
						<span class="text-chart-fat">
							{m['home.previewFat']({ amount: formatNumber(SAMPLE_DAY.fatG) })}
						</span>
						<span class="text-chart-protein">
							{m['home.previewProtein']({ amount: formatNumber(SAMPLE_DAY.proteinG) })}
						</span>
					</div>
				</div>
			</div>
		</div>

		<div
			class="order-1 flex min-h-[55svh] flex-col gap-10 p-6 sm:p-8 lg:order-2 lg:grid lg:min-h-0 lg:grid-rows-[minmax(2rem,1fr)_auto_minmax(2rem,1fr)] lg:gap-6 lg:px-12 lg:py-10"
		>
			<nav class="flex items-center justify-end gap-5 text-sm text-muted-foreground lg:self-start">
				<a href={resolve('docs')} class="tap relative transition-colors hover:text-foreground">
					{m['nav.docs']()}
				</a>
				<a
					href="https://github.com/WhyAsh5114/MyFit"
					target="_blank"
					rel="noopener noreferrer"
					class="tap relative transition-colors hover:text-foreground"
				>
					{m['nav.github']()}
				</a>
			</nav>

			<div class="mx-auto my-auto flex w-full max-w-md flex-col gap-5">
				<div class="flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
					<img src={favicon} alt="" class="size-12 object-contain sm:size-14" />
					{m['app.name']()}
				</div>
				<h1
					class="text-3xl leading-[1.1] font-semibold tracking-tight text-balance motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-out motion-safe:fade-in motion-safe:slide-in-from-bottom-4 sm:text-4xl xl:text-5xl"
				>
					{m['home.heroTitle']()}
				</h1>
				<p
					class="text-base leading-relaxed text-muted-foreground motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-out motion-safe:fill-mode-both motion-safe:[animation-delay:60ms] motion-safe:fade-in motion-safe:slide-in-from-bottom-3"
				>
					{m['home.heroSubtitle']()}
				</p>
				<div
					class="pt-1 motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-out motion-safe:fill-mode-both motion-safe:[animation-delay:120ms] motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
				>
					<Button size="lg" href={resolve('login')}>{m['home.openApp']()}</Button>
				</div>
			</div>
		</div>
	</section>

	<!-- Continuous 50/50 architectural grid carrying the hero's center seam straight down. -->
	<main class="flex flex-1 flex-col">
		<div class="grid border-b lg:grid-cols-2">
			<section
				{@attach revealOnce}
				class="group/breakfast flex flex-col p-6 py-10 {entrance} motion-safe:transition-opacity sm:p-8 sm:py-12 lg:border-r lg:px-12 lg:py-16"
			>
				<div class="mx-auto flex w-full max-w-md flex-1 flex-col gap-8">
					<div
						class="flex flex-col gap-3 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:group-data-pending/breakfast:translate-y-6"
					>
						<p class="label-mono">{m['home.foodsStep']()}</p>
						<h2 class="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
							{m['home.breakfastTitle']()}
						</h2>
						<p class="leading-relaxed text-muted-foreground">{m['home.breakfastBody']()}</p>
					</div>
					<BreakfastDemo />
				</div>
			</section>

			<section
				{@attach revealOnce}
				class="flex flex-col border-t p-6 py-10 {entrance} motion-safe:transition-[opacity,translate] motion-safe:data-pending:translate-y-6 sm:p-8 sm:py-12 lg:border-t-0 lg:px-12 lg:py-16"
			>
				<div class="mx-auto flex w-full max-w-md flex-1 flex-col gap-8">
					<div class="flex flex-col gap-3">
						<p class="label-mono">{m['home.chatStep']()}</p>
						<h2 class="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
							{m['home.chatTitle']()}
						</h2>
						<p class="leading-relaxed text-muted-foreground">{m['home.chatBody']()}</p>
						<p class="leading-relaxed text-muted-foreground">{m['home.chatReview']()}</p>
					</div>
					<ChatPreview />
				</div>
			</section>
		</div>

		<section class="border-b bg-muted/40">
			<div
				class="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-6 px-6 py-10 sm:px-8"
			>
				<div class="flex flex-col gap-1">
					<h2 class="text-lg font-semibold tracking-tight sm:text-xl">
						{m['home.closingTitle']()}
					</h2>
					<p class="text-sm text-muted-foreground">{m['home.closingBody']()}</p>
				</div>
				<Button size="lg" href={resolve('login')}>{m['home.openApp']()}</Button>
			</div>
		</section>

		<!-- Pointless inside the app, whether it came from a store or the browser. -->
		{#if !Capacitor.isNativePlatform()}
			<section id="install" class="border-b [@media(display-mode:standalone)]:hidden">
				<div class="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10 sm:px-8 sm:py-12">
					<div class="flex flex-col gap-3">
						<h2 class="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
							{m['home.installTitle']()}
						</h2>
						<p class="leading-relaxed text-muted-foreground">{m['home.installBody']()}</p>
					</div>
					<InstallSteps />
				</div>
			</section>
		{/if}
	</main>

	<footer>
		<div
			class="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-muted-foreground sm:px-8"
		>
			<span class="font-mono">{m['home.footerMeta']()}</span>
			<nav class="flex flex-wrap items-center gap-5">
				<a
					href={resolve('privacy-policy')}
					class="tap relative transition-colors hover:text-foreground"
				>
					{m['legal.privacyPolicy']()}
				</a>
				<a
					href={resolve('terms-of-service')}
					class="tap relative transition-colors hover:text-foreground"
				>
					{m['legal.termsOfService']()}
				</a>
				<a
					href="https://discord.com/invite/2g9YPD6PQu"
					target="_blank"
					rel="noopener noreferrer"
					class="tap relative transition-colors hover:text-foreground"
				>
					{m['home.discord']()}
				</a>
				<a
					href="https://github.com/WhyAsh5114/MyFit"
					target="_blank"
					rel="noopener noreferrer"
					class="tap relative transition-colors hover:text-foreground"
				>
					{m['nav.github']()}
				</a>
			</nav>
		</div>
	</footer>
</div>
