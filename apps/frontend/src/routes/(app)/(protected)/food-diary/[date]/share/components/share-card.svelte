<script lang="ts">
	import favicon from '#lib/assets/favicon.webp';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import type { DayShareSummary } from '#lib/domain/nutrition/share-summary.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import type { CalendarDate } from '@internationalized/date';
	import ActivityCard from './cards/activity-card.svelte';
	import MacrosCard from './cards/macros-card.svelte';
	import MealsCard from './cards/meals-card.svelte';
	import MicrosCard from './cards/micros-card.svelte';
	import {
		CARD_BACKDROPS,
		CARD_HEIGHT,
		CARD_WIDTH,
		type ShareCardKind,
		type ShareFormat,
		type SharePrivacy,
		type ShareTheme
	} from './share-types.js';

	type Props = {
		kind: ShareCardKind;
		theme: ShareTheme;
		format: ShareFormat;
		privacy: SharePrivacy;
		summary: DayShareSummary;
		selectedDay: CalendarDate;
		timezone: string;
		finished: boolean;
		age: number | null;
		element?: HTMLElement | null;
		class?: string;
	};

	let {
		kind,
		theme,
		format,
		privacy,
		summary,
		selectedDay,
		timezone,
		finished,
		age,
		element = $bindable(null),
		class: className
	}: Props = $props();

	let scale = $state(1);

	function trackScale(node: HTMLElement) {
		const update = () => {
			const width = node.getBoundingClientRect().width;
			if (width > 0) scale = width / CARD_WIDTH;
		};
		update();
		const observer = new ResizeObserver(update);
		observer.observe(node);
		return () => observer.disconnect();
	}

	const posterHeight = $derived(CARD_HEIGHT[format]);
	const backdropSrc = $derived(CARD_BACKDROPS[kind]);
	const dateLabel = $derived(formatDate(selectedDay.toDate(timezone), 'short'));

	const goalLabel = $derived.by(() => {
		if (summary.goal === 'cut') return m['foodDiary.share.goalCut']();
		if (summary.goal === 'bulk') return m['foodDiary.share.goalBulk']();
		return m['foodDiary.share.goalMaintain']();
	});

	const footerTag = $derived.by(() => {
		if (kind === 'macros') {
			if (privacy.hideTargets || summary.target === null) return m['foodDiary.share.dailyIntake']();
			const phase = finished ? m['foodDiary.share.finished']() : m['foodDiary.share.inProgress']();
			return `${goalLabel} · ${phase}`;
		}
		if (kind === 'micros') {
			if (age === null) return m['foodDiary.share.driLabel']();
			return m['foodDiary.share.driLabelAge']({ age: formatNumber(age) });
		}
		if (kind === 'activity') {
			if (privacy.hideCalories || !summary.stats) return m['foodDiary.share.movementLog']();
			const tdee = summary.stats.bmr + summary.stats.caloriesBurned + summary.stats.tef.total;
			return m['foodDiary.share.tdeeLabel']({ amount: formatNumber(tdee) });
		}
		if (privacy.hideCalories) {
			return summary.mealShares.length === 1
				? m['foodDiary.share.oneMealLogged']()
				: m['foodDiary.share.mealsLogged']({ count: summary.mealShares.length });
		}
		return m['foodDiary.share.total']({ amount: formatNumber(summary.eaten.kcal) });
	});

	const footerPill = $derived.by(() => {
		if (kind === 'macros') return m['foodDiary.share.cardMacros']();
		if (kind === 'micros') return m['foodDiary.share.cardMicros']();
		if (kind === 'activity') return m['foodDiary.share.cardActivity']();
		return m['foodDiary.share.cardMeals']();
	});
</script>

<!-- Outer wrapper sets the display aspect ratio and scales the fixed 360px poster uniformly. -->
<div
	class={cn(
		'dark relative w-full overflow-hidden rounded-2xl border border-white/15 select-none',
		format === '9:16' ? 'aspect-9/16' : 'aspect-4/5',
		className
	)}
	{@attach trackScale}
>
	<!--
		Text is single-line by default: the export locks each box to its on-screen width, and Android
		WebView can lay the same text out slightly wider there, which would wrap it. Sentences that
		should wrap opt back in with `whitespace-normal`.
	-->
	<!-- Scoped `dark` keeps MyFit theme tokens crisp over both card backdrops (same pattern as `+page.svelte`). -->
	<article
		bind:this={element}
		class="share-card dark absolute top-0 left-0 flex flex-col overflow-hidden bg-background p-5 whitespace-nowrap text-foreground"
		data-theme={theme}
		style:width={`${CARD_WIDTH}px`}
		style:height={`${posterHeight}px`}
		style:transform={`scale(${scale})`}
		style:transform-origin="top left"
	>
		{#if theme === 'photo'}
			<img
				src={backdropSrc}
				alt=""
				class="pointer-events-none absolute inset-0 size-full object-cover opacity-80 brightness-75 contrast-105"
			/>
			<div class="sc-scrim pointer-events-none absolute inset-0"></div>
		{:else}
			<div class="sc-dots pointer-events-none absolute inset-0"></div>
		{/if}

		{#if theme === 'dark'}
			<div class="pointer-events-none absolute inset-x-0 top-0 h-1 bg-primary"></div>
		{/if}

		<div class="relative z-10 flex min-h-0 flex-1 flex-col justify-between gap-3">
			<div class="flex shrink-0 items-center justify-between gap-2">
				<div class="flex items-center gap-1.5">
					<img
						src={favicon}
						alt=""
						class={cn('size-6 object-contain', theme === 'photo' && 'sc-logo-white')}
					/>
					<span class="text-[15px] font-semibold tracking-tight">{m['app.name']()}</span>
				</div>
				{#if !privacy.hideDate}
					<span class="label-mono whitespace-nowrap">{dateLabel}</span>
				{/if}
			</div>

			<!-- Fixed inner composition: identical in 4:5 and 9:16; 9:16 simply adds vertical space around it. -->
			<div class="flex min-h-0 flex-1 flex-col justify-center gap-3">
				{#if kind === 'macros'}
					<MacrosCard {summary} {privacy} {finished} />
				{:else if kind === 'micros'}
					<MicrosCard {summary} {privacy} />
				{:else if kind === 'activity'}
					<ActivityCard {summary} {privacy} />
				{:else}
					<MealsCard {summary} {privacy} />
				{/if}
			</div>

			<div class="flex shrink-0 flex-col gap-2">
				<Separator />
				<div class="flex items-center justify-between gap-2">
					<span class="label-mono truncate">{footerTag}</span>
					<Badge variant="outline" class="label-mono border-primary/45 text-[9.5px] text-primary">
						{footerPill}
					</Badge>
				</div>
			</div>
		</div>
	</article>
</div>

<style>
	.share-card[data-theme='dark'] {
		background:
			radial-gradient(110% 70% at 88% 8%, oklch(0.32 0.085 253 / 0.72) 0%, transparent 60%),
			radial-gradient(85% 60% at 0% 100%, oklch(0.25 0.05 250 / 0.65) 0%, transparent 55%),
			oklch(0.16 0.014 252);
	}

	.sc-scrim {
		background: linear-gradient(
			180deg,
			oklch(0.12 0.02 254 / 0.72) 0%,
			oklch(0.12 0.02 254 / 0.48) 38%,
			oklch(0.11 0.015 254 / 0.88) 76%,
			oklch(0.11 0.015 254 / 0.96) 100%
		);
	}

	.sc-dots {
		background-image: radial-gradient(
			color-mix(in oklab, var(--foreground) 8%, transparent) 1px,
			transparent 1px
		);
		background-size: 14px 14px;
	}

	.sc-logo-white {
		filter: brightness(0) invert(1);
	}
</style>
