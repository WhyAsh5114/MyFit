<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import type { Snippet } from 'svelte';
	import type { Action } from 'svelte/action';
	import { getOnboarding, isSkip, STEP_FORM_ID } from './onboarding.svelte.js';

	type Props = {
		title: string;
		description: string;
		/** The room the gauge has: `beside` puts the title next to a small one. */
		layout?: 'below' | 'beside';
		/** A graphic next to the gauge. */
		graphic?: Snippet;
		submitLabel?: string;
		/** For a step that is a superform. The others send `onSubmit`. */
		enhance?: Action<HTMLFormElement>;
		onSubmit?: (options: { skip: boolean }) => void;
		children: Snippet;
	};
	let {
		title,
		description,
		layout = 'below',
		graphic,
		submitLabel = m['onboarding.next'](),
		enhance = () => {},
		onSubmit,
		children
	}: Props = $props();

	const onboarding = getOnboarding();
</script>

{#snippet heading()}
	<div class="flex flex-col gap-1">
		<h1 class="text-2xl leading-tight font-semibold tracking-tight text-balance">{title}</h1>
		<p class="text-muted-foreground">{description}</p>
	</div>
{/snippet}

<form
	id={STEP_FORM_ID}
	class="flex grow flex-col gap-4"
	novalidate
	use:enhance
	onsubmit={(event) => {
		if (!onSubmit) return;
		event.preventDefault();
		onSubmit({ skip: isSkip(event.submitter) });
	}}
	in:fly|global={{ x: 20, duration: prefersReducedMotion.current ? 0 : 300, easing: cubicOut }}
>
	{#if layout === 'beside'}
		<div class="flex h-27 flex-col justify-center pl-31">{@render heading()}</div>
	{:else}
		<!-- The gauge is drawn over this space by the layout, which keeps it between steps. -->
		<div class="h-46 shrink-0">{@render graphic?.()}</div>
		{@render heading()}
	{/if}
	{@render children()}
	<!-- Stays in view when the step is taller than the screen. -->
	<div class="sticky bottom-0 mt-auto -mb-4 bg-background pt-2 pb-4">
		<Button type="submit" class="h-11 w-full" disabled={onboarding.isPending}>
			{submitLabel}
			{#if onboarding.isPending}<Spinner />{:else}<ArrowRightIcon />{/if}
		</Button>
	</div>
</form>
