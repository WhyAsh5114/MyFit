<script lang="ts">
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { HistoryOverlay } from '#lib/hooks/history-overlay.svelte.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import DownloadIcon from '@lucide/svelte/icons/download';
	import ShareIcon from '@lucide/svelte/icons/share';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
	import {
		SHARE_THEMES,
		type ShareFormat,
		type SharePrivacy,
		type ShareTheme
	} from './share-types.js';

	type Props = {
		theme: ShareTheme;
		format: ShareFormat;
		privacy: SharePrivacy;
		exporting: 'share' | 'save' | null;
		canSave: boolean;
		canShare: boolean;
		onShare: () => void;
		onSave: () => void;
	};

	let {
		theme = $bindable('photo'),
		format = $bindable('4:5'),
		privacy = $bindable({ hideCalories: false, hideTargets: false, hideDate: false }),
		exporting,
		canSave,
		canShare,
		onShare,
		onSave
	}: Props = $props();

	const privacySheet = new HistoryOverlay('share-privacy');

	const themeLabels: Record<ShareTheme, () => string> = {
		photo: m['foodDiary.share.backdropPhoto'],
		dark: m['foodDiary.share.backdropNavy']
	};

	const swatchClass: Record<ShareTheme, string> = {
		photo: 'swatch-photo',
		dark: 'swatch-dark'
	};

	const activePrivacyCount = $derived(
		Number(privacy.hideCalories) + Number(privacy.hideTargets) + Number(privacy.hideDate)
	);

	function cycleTheme() {
		const index = SHARE_THEMES.indexOf(theme);
		theme = SHARE_THEMES[(index + 1) % SHARE_THEMES.length];
	}

	function toggleFormat() {
		format = format === '4:5' ? '9:16' : '4:5';
	}
</script>

<!-- Single floating dock (Direction C): backdrop cycle, ratio flip, privacy sheet, save, and share. -->
<div
	class={cn(
		'mx-auto flex items-center gap-1 rounded-2xl border bg-card p-1.5',
		canShare ? 'w-full max-w-sm' : 'w-fit'
	)}
>
	<Button
		variant="ghost"
		size="icon"
		class="size-11 rounded-xl"
		onclick={cycleTheme}
		aria-label={m['foodDiary.share.cycleBackdrop']({ current: themeLabels[theme]() })}
	>
		<span
			class={cn('size-6 rounded-full border border-border', swatchClass[theme])}
			aria-hidden="true"
		></span>
	</Button>

	<Button
		variant="ghost"
		class="h-11 rounded-xl px-2.5 text-xs font-semibold tabular-nums"
		onclick={toggleFormat}
		aria-label={m['foodDiary.share.toggleSize']({ size: format })}
	>
		{format === '4:5' ? m['foodDiary.share.sizePost']() : m['foodDiary.share.sizeStory']()}
	</Button>

	<Separator orientation="vertical" class="mx-1 h-6 data-vertical:self-center" />

	<Button
		variant="ghost"
		size="icon"
		class="relative size-11 rounded-xl"
		onclick={() => (privacySheet.open = true)}
		aria-label={m['foodDiary.share.privacy']()}
	>
		<SlidersHorizontalIcon />
		{#if activePrivacyCount > 0}
			<span
				class="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-primary text-[0.625rem] font-semibold text-primary-foreground tabular-nums"
				aria-hidden="true"
			>
				{activePrivacyCount}
			</span>
		{/if}
	</Button>

	{#if canSave}
		<Button
			variant="ghost"
			size="icon"
			class="size-11 rounded-xl"
			onclick={onSave}
			disabled={exporting !== null}
			aria-label={m['foodDiary.share.saveButton']()}
		>
			{#if exporting === 'save'}
				<Spinner />
			{:else}
				<DownloadIcon />
			{/if}
		</Button>
	{/if}

	{#if canShare}
		<Button onclick={onShare} disabled={exporting !== null} class="h-11 flex-1 rounded-xl px-4">
			{#if exporting === 'share'}
				<Spinner />
			{:else}
				<ShareIcon />
			{/if}
			{m['foodDiary.share.shareButton']()}
		</Button>
	{/if}
</div>

<ResponsiveDialog
	bind:open={() => privacySheet.open, (open) => (privacySheet.open = open)}
	title={m['foodDiary.share.privacy']()}
	description={m['foodDiary.share.privacyDescription']()}
>
	<div class="flex flex-col">
		<div class="flex min-h-11 items-center justify-between gap-3">
			<Label for="share-hide-calories" class="flex-1 cursor-pointer font-normal">
				{m['foodDiary.share.hideCalories']()}
			</Label>
			<Switch id="share-hide-calories" bind:checked={privacy.hideCalories} />
		</div>
		<div class="flex min-h-11 items-center justify-between gap-3">
			<Label for="share-hide-targets" class="flex-1 cursor-pointer font-normal">
				{m['foodDiary.share.hideTargets']()}
			</Label>
			<Switch id="share-hide-targets" bind:checked={privacy.hideTargets} />
		</div>
		<div class="flex min-h-11 items-center justify-between gap-3">
			<Label for="share-hide-date" class="flex-1 cursor-pointer font-normal">
				{m['foodDiary.share.hideDate']()}
			</Label>
			<Switch id="share-hide-date" bind:checked={privacy.hideDate} />
		</div>
	</div>
	{#snippet footer()}
		<Button variant="secondary" class="h-11 w-full" onclick={() => (privacySheet.open = false)}>
			{m['common.done']()}
		</Button>
	{/snippet}
</ResponsiveDialog>

<style>
	.swatch-photo {
		background: linear-gradient(
			135deg,
			oklch(0.24 0 0) 0%,
			oklch(0.55 0 0) 58%,
			var(--primary) 100%
		);
	}

	.swatch-dark {
		background: oklch(0.2 0.04 252);
	}
</style>
