<script lang="ts">
	import { getLocalTimeZone, today } from '@internationalized/date';
	import HeartHandshakeIcon from '@lucide/svelte/icons/heart-handshake';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { healthAppName } from '#lib/features/capacitor-health/health-app-name.js';
	import { useRequestStepsAccess } from '#lib/features/capacitor-health/mutations/request-steps-access.js';
	import { useStepsByDate } from '#lib/features/capacitor-health/queries/get-steps-by-date.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import type { HealthStatus } from './activity-form.svelte.js';

	/** Undefined while it is checked. */
	let { status }: { status: HealthStatus | undefined } = $props();

	const source = healthAppName();
	const requestAccess = useRequestStepsAccess();
	const todaysSteps = useStepsByDate(() => today(getLocalTimeZone()));
	const count = $derived(todaysSteps.data?.samples.at(0)?.value);

	const note = $derived.by(() => {
		if (status === undefined) return m['foodDiary.activityGoal.healthChecking']();
		if (status === 'unavailable') return m['foodDiary.activityGoal.healthUnavailable']();
		if (status === 'denied') return m['foodDiary.activityGoal.healthDenied']({ source });
		if (todaysSteps.isError) return m['foodDiary.activityGoal.healthFailed']();
		if (!todaysSteps.data) return m['foodDiary.steps.reading']();
		if (count === undefined) return m['foodDiary.steps.none']();
		const time = formatDate(new Date(todaysSteps.dataUpdatedAt), 'time');
		return m['foodDiary.steps.updatedAt']({ source, time });
	});
</script>

<div class="flex flex-col gap-2">
	{#if status === 'granted' && count !== undefined}
		<div class="flex items-baseline justify-between gap-4 text-sm font-medium">
			<span>{m['foodDiary.activityGoal.todaysSteps']()}</span>
			<span class="tabular-nums">{formatNumber(count)}</span>
		</div>
	{/if}
	<p class="mb-0! text-xs text-muted-foreground" aria-live="polite">{note}</p>
	{#if status === 'denied'}
		<Button
			type="button"
			variant="outline"
			class="h-11"
			disabled={requestAccess.isPending}
			onclick={() => requestAccess.mutate()}
		>
			{m['foodDiary.activityGoal.healthGrant']()}
			{#if requestAccess.isPending}<Spinner />{:else}<HeartHandshakeIcon />{/if}
		</Button>
	{/if}
</div>
