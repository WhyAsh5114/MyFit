<script lang="ts">
	import { getLocalTimeZone } from '@internationalized/date';
	import { toast } from 'svelte-sonner';
	import { buildDayShareSummary } from '#lib/domain/nutrition/share-summary.js';
	import {
		isFinishedDay,
		parseSelectedDay
	} from '#lib/features/food-diary/_common/selected-day.js';
	import { m } from '#lib/paraglide/messages.js';
	import { downloadBlob, isShareCanceled } from '#lib/services/share-file.js';
	import type { PageProps } from './$types';
	import {
		canSaveImage,
		canShareImage,
		exportCardToPng,
		shareImageBlob
	} from './components/export-card-image.js';
	import ShareCarousel from './components/share-carousel.svelte';
	import ShareControls from './components/share-controls.svelte';
	import type {
		ShareCardKind,
		ShareFormat,
		SharePrivacy,
		ShareTheme
	} from './components/share-types.js';

	let { data }: PageProps = $props();

	const timezone = getLocalTimeZone();
	const selectedDay = $derived(parseSelectedDay(data.day));
	const finished = $derived(isFinishedDay(selectedDay));

	const summary = $derived(
		buildDayShareSummary({
			foodEntries: data.foodEntries,
			activityEntries: data.activityEntries,
			meals: data.meals,
			macroMetrics: data.macroMetrics,
			macroTargets: data.macroTargets,
			finished
		})
	);

	let carousel = $state<ShareCarousel>();
	let selectedCard = $state<ShareCardKind>('macros');
	let theme = $state<ShareTheme>('photo');
	let format = $state<ShareFormat>('4:5');
	let privacy = $state<SharePrivacy>({
		hideCalories: false,
		hideTargets: false,
		hideDate: false
	});
	let exporting = $state<'share' | 'save' | null>(null);
	const saveAvailable = canSaveImage();
	const shareAvailable = canShareImage();

	function filename() {
		return `myfit-${selectedDay.toString()}-${selectedCard}.png`;
	}

	async function exportActiveCard() {
		const element = carousel?.getActiveElement() ?? null;
		if (!element) throw new Error('Active share card is not mounted');
		return exportCardToPng(element, format);
	}

	async function handleShare() {
		if (exporting !== null || !shareAvailable) return;
		exporting = 'share';
		try {
			const blob = await exportActiveCard();
			const result = await shareImageBlob(blob, filename());
			if (result === 'saved') toast.success(m['foodDiary.share.saved']());
		} catch (error) {
			if (isShareCanceled(error)) return;
			toast.error(m['foodDiary.share.exportFailed']());
		} finally {
			exporting = null;
		}
	}

	async function handleSave() {
		if (exporting !== null || !saveAvailable) return;
		exporting = 'save';
		try {
			const blob = await exportActiveCard();
			downloadBlob(blob, filename());
			toast.success(m['foodDiary.share.saved']());
		} catch {
			toast.error(m['foodDiary.share.exportFailed']());
		} finally {
			exporting = null;
		}
	}
</script>

<div class="flex flex-1 flex-col justify-between gap-4 py-2">
	<div class="flex flex-1 flex-col justify-center">
		<ShareCarousel
			bind:this={carousel}
			bind:selectedCard
			{theme}
			{format}
			{privacy}
			{summary}
			{selectedDay}
			{timezone}
			{finished}
			age={data.macroMetrics?.age ?? null}
		/>
	</div>

	<ShareControls
		bind:theme
		bind:format
		bind:privacy
		{exporting}
		canSave={saveAvailable}
		canShare={shareAvailable}
		onShare={handleShare}
		onSave={handleSave}
	/>
</div>
