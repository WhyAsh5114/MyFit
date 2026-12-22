<script lang="ts">
	import * as Carousel from '#lib/components/ui/carousel/index.js';
	import type { CarouselAPI } from '#lib/components/ui/carousel/context.js';
	import type { DayShareSummary } from '#lib/domain/nutrition/share-summary.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import type { CalendarDate } from '@internationalized/date';
	import { prefersReducedMotion } from 'svelte/motion';
	import ShareCard from './share-card.svelte';
	import {
		SHARE_CARDS,
		type ShareCardKind,
		type ShareFormat,
		type SharePrivacy,
		type ShareTheme
	} from './share-types.js';

	type Props = {
		selectedCard: ShareCardKind;
		theme: ShareTheme;
		format: ShareFormat;
		privacy: SharePrivacy;
		summary: DayShareSummary;
		selectedDay: CalendarDate;
		timezone: string;
		finished: boolean;
		age: number | null;
	};

	let {
		selectedCard = $bindable('macros'),
		theme,
		format,
		privacy,
		summary,
		selectedDay,
		timezone,
		finished,
		age
	}: Props = $props();

	let api = $state<CarouselAPI>();
	let cardElements: Record<ShareCardKind, HTMLElement | null> = {
		macros: null,
		micros: null,
		activity: null,
		meals: null
	};

	/** Returns the live unscaled `<article>` element for the currently selected card. */
	export function getActiveElement(): HTMLElement | null {
		return cardElements[selectedCard];
	}

	// Matches `summary-pages.svelte`: Embla's constant 14 settles in ~250ms (within DESIGN.md's 200-300ms budget).
	const SLIDE_DURATION = 14;

	const labels: Record<ShareCardKind, () => string> = {
		macros: m['foodDiary.share.cardMacros'],
		micros: m['foodDiary.share.cardMicros'],
		activity: m['foodDiary.share.cardActivity'],
		meals: m['foodDiary.share.cardMeals']
	};

	const selectedIndex = $derived(Math.max(0, SHARE_CARDS.indexOf(selectedCard)));

	$effect(() => {
		const carousel = api;
		if (!carousel) return;

		const onSelect = () => {
			const next = SHARE_CARDS[carousel.selectedScrollSnap()];
			if (next) selectedCard = next;
		};
		const onRelease = () => {
			carousel
				.internalEngine()
				.scrollBody.useDuration(prefersReducedMotion.current ? 0 : SLIDE_DURATION);
		};

		carousel.on('select', onSelect);
		carousel.on('pointerUp', onRelease);
		return () => {
			carousel.off('select', onSelect);
			carousel.off('pointerUp', onRelease);
		};
	});

	function selectCard(index: number) {
		const kind = SHARE_CARDS[index];
		if (!kind) return;
		selectedCard = kind;
		api?.scrollTo(index, prefersReducedMotion.current);
	}
</script>

<div class="flex flex-col gap-2">
	<Carousel.Root
		opts={{ align: 'center', loop: true, duration: SLIDE_DURATION }}
		setApi={(instance) => (api = instance)}
		aria-label={m['foodDiary.share.cardsLabel']()}
		class="-mx-4"
	>
		<Carousel.Content class="-ms-3 touch-pan-y">
			{#each SHARE_CARDS as kind, index (kind)}
				{@const isSelected = index === selectedIndex}
				<!-- Item basis matches the card slot width directly so neighbors always peek on both phones and desktop. -->
				<Carousel.Item
					class={cn('ps-3', format === '9:16' ? 'max-w-[66%] basis-59' : 'max-w-[82%] basis-84')}
					aria-label={labels[kind]()}
				>
					<div
						class={cn(
							'relative transition-opacity duration-200 ease-out',
							isSelected ? 'opacity-100' : 'opacity-45 hover:opacity-70'
						)}
					>
						<ShareCard
							{kind}
							{theme}
							{format}
							{privacy}
							{summary}
							{selectedDay}
							{timezone}
							{finished}
							{age}
							bind:element={cardElements[kind]}
						/>
						{#if !isSelected}
							<!-- Pointer shortcut to center a peeking card; dot buttons provide the keyboard control. -->
							<button
								type="button"
								tabindex="-1"
								aria-hidden="true"
								class="absolute inset-0 z-20 cursor-pointer rounded-2xl bg-transparent"
								onclick={() => selectCard(index)}
							></button>
						{/if}
					</div>
				</Carousel.Item>
			{/each}
		</Carousel.Content>
	</Carousel.Root>

	<div class="flex justify-center" role="group" aria-label={m['foodDiary.share.cardsLabel']()}>
		{#each SHARE_CARDS as kind, index (kind)}
			<button
				type="button"
				class="group tap relative grid h-6 w-11 place-items-center"
				aria-label={labels[kind]()}
				aria-current={selectedIndex === index}
				onclick={() => selectCard(index)}
			>
				<span
					class="h-1.5 w-1.5 rounded-full bg-input transition-colors duration-150 ease-out group-aria-current:w-5 group-aria-current:bg-foreground"
				></span>
			</button>
		{/each}
	</div>
</div>
