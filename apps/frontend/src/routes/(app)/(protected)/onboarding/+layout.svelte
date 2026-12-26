<script lang="ts">
	import { goto, onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import { ArrowLeftIcon } from '@lucide/svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import BuildGauge from './components/build-gauge.svelte';
	import { startOnboarding, STEP_FORM_ID, STEPS } from './components/onboarding.svelte.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// svelte-ignore state_referenced_locally
	const onboarding = startOnboarding(data.ownerId, data.goal);
	const step = $derived(onboarding.step);

	// The steps share this scroll area, so a new one would open where the last was scrolled to.
	let scroller = $state<HTMLElement | null>(null);
	$effect(() => {
		if (step >= 0) scroller?.scrollTo(0, 0);
	});

	/** Where the gauge sits on each step, to leave room for the step's own graphic. */
	const GAUGE_PLACE = [
		'translate-x-[calc(50cqw-6.25rem)]',
		'translate-y-2 scale-80',
		'translate-x-[calc(50cqw-6.25rem)]',
		'scale-[0.54]',
		'translate-x-[calc(50cqw-6.25rem)]'
	];

	function back() {
		// Opened directly, there is no page behind this one in the history.
		if (history.length > 1) history.back();
		else {
			const behind = step === 0 ? resolve('settings') : onboarding.stepHref(step - 1);
			void goto(behind, { replace: true });
		}
	}

	// The gauge turns into the diary's own, which has the same `view-transition-name`.
	onNavigate(({ to, complete }) => {
		if (!to?.route.id?.includes('/food-diary/')) return;
		if (!document.startViewTransition || prefersReducedMotion.current) return;
		return new Promise<void>((ready) => {
			document.startViewTransition(async () => {
				ready();
				await complete;
			});
		});
	});
</script>

<div
	class="mx-auto flex h-full max-w-xl flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
>
	<header class="flex h-14 shrink-0 items-center gap-2 px-2">
		<Button
			variant="ghost"
			size="icon"
			class={['size-11', step === 0 && !onboarding.redo && 'invisible']}
			aria-label={m['common.back']()}
			onclick={back}
		>
			<ArrowLeftIcon />
		</Button>
		<div
			class="flex flex-1 gap-1"
			role="progressbar"
			aria-valuemin={1}
			aria-valuemax={STEPS.length}
			aria-valuenow={step + 1}
			aria-label={m['onboarding.progress']({ step: step + 1, total: STEPS.length })}
		>
			{#each STEPS as { name }, index (name)}
				<span class="h-1 flex-1 overflow-hidden rounded-full bg-muted">
					<span
						class={[
							'block h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-reduce:transition-none',
							index > step && 'scale-x-0'
						]}
					></span>
				</span>
			{/each}
		</div>
		<Button
			type="submit"
			form={STEP_FORM_ID}
			value="skip"
			variant="ghost"
			class="h-11 text-muted-foreground"
			disabled={onboarding.isPending}
		>
			{onboarding.bodyChange ? m['onboarding.skipRest']() : m['onboarding.setUpLater']()}
		</Button>
	</header>

	<div bind:this={scroller} class="no-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
		<div class="@container relative flex min-h-full flex-col px-4 pt-1 pb-4">
			<div
				class={[
					'pointer-events-none absolute left-4 size-50 origin-top-left transition-transform duration-500 ease-out motion-reduce:transition-none',
					GAUGE_PLACE[step]
				]}
			>
				<BuildGauge {step} goal={onboarding.goal} />
			</div>
			{@render children()}
		</div>
	</div>
</div>
