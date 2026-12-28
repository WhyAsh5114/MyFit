<script lang="ts">
	import { getLocalTimeZone, parseDate } from '@internationalized/date';
	import { Capacitor } from '@capacitor/core';
	import ActivityIcon from '@lucide/svelte/icons/activity';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import FootprintsIcon from '@lucide/svelte/icons/footprints';
	import HeartHandshakeIcon from '@lucide/svelte/icons/heart-handshake';
	import RefreshCwIcon from '@lucide/svelte/icons/refresh-cw';
	import { resolve } from '$app/paths';
	import FormHeader from '#lib/components/form-header.svelte';
	import * as Item from '#lib/components/ui/item/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { hasHealth } from '#lib/features/capacitor-health/has-health.js';
	import { useRequestStepsAccess } from '#lib/features/capacitor-health/mutations/request-steps-access.js';
	import { useStepsAccess } from '#lib/features/capacitor-health/queries/get-steps-access.js';
	import { useStepsByDate } from '#lib/features/capacitor-health/queries/get-steps-by-date.js';
	import { ACTIVITY_LABELS } from '#lib/features/food-diary/goal/labels.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import SyncHealthData from '../components/sync-health-data.svelte';
	import StepsChart from './components/steps-chart.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const day = $derived(parseDate(data.day));
	const daySteps = useStepsByDate(() => day);
	const access = useStepsAccess();
	const requestAccess = useRequestStepsAccess();

	/** What the diary saved. A refresh updates it through `SyncHealthData`. */
	const entry = $derived(
		data.activityEntries.find((e) => e.systemGenerated && e.quantityUnit === 'steps')
	);
	const activityType = $derived(data.activityPreferences?.adjustmentType ?? 'Manual');
	/** A brand name, so it isn't translated. */
	const source = Capacitor.getPlatform() === 'ios' ? 'Apple Health' : 'Health Connect';

	/** Whether this device can refresh the count, and if not, why. */
	const reading = $derived.by(() => {
		// The setting changed since, so a new count would not be saved.
		if (activityType !== 'Dynamic') return 'off';
		if (!hasHealth()) return 'elsewhere';
		if (access.data === false) return 'denied';
		if (access.isError || daySteps.isError) return 'failed';
		return 'ready';
	});
	const busy = $derived(access.isFetching || daySteps.isFetching);

	const note = $derived.by(() => {
		if (reading === 'off') return null;
		if (reading === 'elsewhere') return m['foodDiary.steps.elsewhere']();
		if (reading === 'denied') return m['foodDiary.steps.denied']({ source });
		if (reading === 'failed') return m['foodDiary.steps.failed']();
		if (!daySteps.data) return m['foodDiary.steps.reading']();
		if (daySteps.data.samples.length === 0) return m['foodDiary.steps.none']();
		const time = formatDate(new Date(daySteps.dataUpdatedAt), 'time');
		return m['foodDiary.steps.updatedAt']({ source, time });
	});

	async function refresh() {
		await Promise.all([access.refetch(), daySteps.refetch()]);
	}

	function allowAccess() {
		// A refusal leaves the message and the button as they are.
		requestAccess.mutate(undefined, { onSettled: () => void refresh() });
	}
</script>

{#snippet tile(Icon: typeof FootprintsIcon)}
	<span
		class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted"
		aria-hidden="true"
	>
		<Icon class="size-5" />
	</span>
{/snippet}
{#snippet figure(value: string, label: string)}
	<div class="flex flex-col gap-0.5 last:text-end">
		<span class="text-3xl font-semibold tracking-tight tabular-nums">{value}</span>
		<span class="text-sm text-muted-foreground">{label}</span>
	</div>
{/snippet}

<SyncHealthData
	selectedDay={day}
	userId={data.ownerId}
	activityEntries={data.activityEntries}
	activityPreferences={data.activityPreferences}
	fixedActivity={data.fixedActivity}
	macroMetrics={data.macroMetrics}
/>

<div class="flex grow flex-col gap-6">
	<FormHeader
		title={m['foodDiary.activity.dailySteps']()}
		description={formatDate(day.toDate(getLocalTimeZone()), 'day')}
	>
		{#snippet media()}
			{@render tile(FootprintsIcon)}
		{/snippet}
	</FormHeader>

	<div class="flex items-end justify-between gap-4">
		{@render figure(formatNumber(entry?.quantity ?? 0), m['foodDiary.steps.count']())}
		{@render figure(`+${formatNumber(entry?.calories ?? 0)}`, m['foodDiary.steps.toGoal']())}
	</div>

	<section class="flex flex-col gap-2">
		<h2 class="label-mono">{m['foodDiary.steps.week']()}</h2>
		<StepsChart days={data.week} />
	</section>

	<!-- The same card as Activity on the goal page, which it opens. -->
	<Item.Root variant="outline" class="flex-nowrap gap-3 rounded-xl bg-card px-3">
		{#snippet child({ props })}
			<a href={resolve('food-diary/goal/activity')} {...props}>
				{@render tile(ActivityIcon)}
				<Item.Content class="min-w-0">
					<Item.Title>{m['foodDiary.activityTitle']()}</Item.Title>
					<Item.Description class="text-xs">{ACTIVITY_LABELS[activityType]()}</Item.Description>
				</Item.Content>
				<ChevronRightIcon class="size-4 shrink-0 text-muted-foreground" />
			</a>
		{/snippet}
	</Item.Root>

	{#if note}
		<div class="mt-auto flex flex-col gap-2">
			<p class="text-center text-xs text-balance text-muted-foreground" aria-live="polite">
				{note}
			</p>
			{#if reading === 'denied'}
				<Button class="h-11" disabled={requestAccess.isPending} onclick={allowAccess}>
					{m['foodDiary.activityGoal.healthGrant']()}
					{#if requestAccess.isPending}<Spinner />{:else}<HeartHandshakeIcon />{/if}
				</Button>
			{:else if reading !== 'elsewhere'}
				<Button variant="outline" class="h-11" disabled={busy} onclick={refresh}>
					{reading === 'failed' ? m['common.retry']() : m['foodDiary.steps.refresh']()}
					{#if busy}<Spinner />{:else}<RefreshCwIcon />{/if}
				</Button>
			{/if}
		</div>
	{/if}
</div>
