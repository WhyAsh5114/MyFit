<script lang="ts">
	import {
		getLocalTimeZone,
		parseDate,
		today,
		type CalendarDate,
		type DateValue
	} from '@internationalized/date';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Calendar from '#lib/components/ui/calendar/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { averageBalance, type DayBalance } from '#lib/domain/nutrition/calorie-balance.js';
	import type { NutritionStatus } from '#lib/domain/nutrition/status.js';
	import { formatDate, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import StatusIcon from '../status-icon.svelte';

	type Props = {
		selectedDay: CalendarDate;
		/** Such as `Yesterday`, under the date. */
		relativeDay: string;
		/** The days of the month on screen that have food; empty while the calendar is closed. */
		balances: DayBalance[];
	};
	let { selectedDay, relativeDay, balances }: Props = $props();

	const monthOf = (day: DateValue) => day.toString().slice(0, 7);

	let open = $state(false);
	// Loading a month's marks gives an equal `selectedDay` as a new object, and the calendar goes back
	// to its month whenever the object changes. Going through the text keeps the same one.
	let dayText = $derived(selectedDay.toString());
	let value = $derived(parseDate(dayText));
	/** The month on screen. */
	let shown = $derived<DateValue>(value);

	/** Today is a way back, so it shows only once there is somewhere to come back from. */
	let awayFromToday = $derived.by(() => {
		const now = today(getLocalTimeZone());
		return value.compare(now) !== 0 || monthOf(shown) !== monthOf(now);
	});

	let byDay = $derived(new Map(balances.map((balance) => [balance.day, balance])));

	const thisYear = today(getLocalTimeZone()).year;
	const years = Array.from({ length: 12 }, (_, i) => thisYear - 10 + i);

	/** The route reads the month in `?month=`, so the marks come from its `load` like all day data. */
	function loadMonth(month: string | null) {
		const query = month ? `?month=${month}` : '';
		void goto(resolve(`food-diary/${selectedDay.toString()}${query}`), {
			replace: true,
			reset: false
		});
	}

	function changeOpen(isOpen: boolean) {
		open = isOpen;
		shown = value;
		loadMonth(isOpen ? monthOf(selectedDay) : null);
	}

	function show(month: DateValue) {
		const changed = monthOf(month) !== monthOf(shown);
		shown = month;
		if (open && changed) loadMonth(monthOf(month));
	}

	/** Picking the open day again clears the calendar's value, which only closes it. */
	function pick(day: DateValue | undefined) {
		if (!day || day.compare(selectedDay) === 0) return changeOpen(false);
		open = false;
		void goto(resolve(`food-diary/${day.toString()}`));
	}

	function statusLabel(status: NutritionStatus) {
		if (status.kind === 'on-target') return m['foodDiary.onTarget']();
		if (status.kind === 'neutral') return undefined;
		return status.direction === 'over'
			? m['foodDiary.offTargetOver']()
			: m['foodDiary.offTargetUnder']();
	}

	/** Read after the date. Svelte's types don't have `aria-description` yet. */
	const describe = (balance: DayBalance | undefined) => ({
		'aria-description':
			balance && (balance.finished ? statusLabel(balance.status) : m['foodDiary.inProgress']())
	});

	/** The calories the average day of a week was over or under, with its sign. */
	function signed(kcal: number) {
		const amount = formatNumber(Math.abs(kcal));
		if (amount === formatNumber(0)) return amount;
		return kcal > 0 ? `+${amount}` : `−${amount}`;
	}
</script>

<Popover.Root bind:open={() => open, changeOpen}>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				variant="ghost"
				class="-mt-1 h-auto flex-col gap-0 py-1 whitespace-normal"
				aria-label={`${m['foodDiary.chooseDay']()}: ${formatDate(selectedDay.toDate(getLocalTimeZone()), 'long')}, ${relativeDay}`}
			>
				<span class="flex items-center gap-1 text-base font-semibold tracking-tight">
					{formatDate(selectedDay.toDate(getLocalTimeZone()), 'long')}
					<ChevronDownIcon class="text-muted-foreground" />
				</span>
				<span class="label-mono">{relativeDay}</span>
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content
		side="bottom"
		collisionPadding={8}
		class="max-h-(--bits-popover-content-available-height) w-[calc(100vw-1rem)] max-w-sm gap-0 overflow-y-auto p-1"
	>
		<!-- 44px cells; on a phone too narrow for them, the seven days share the width. -->
		<Calendar.Calendar
			type="single"
			calendarLabel={m['foodDiary.chooseDay']()}
			bind:value={() => value, pick}
			bind:placeholder={() => shown, (month) => month && show(month)}
			captionLayout="dropdown"
			weekdayFormat="narrow"
			monthFormat="long"
			{years}
			class="p-0 [--cell-size:min(--spacing(11),calc((100vw-1.5rem-2px)/7))]"
			weekSummaryLabel={m['foodDiary.calendar.average']()}
		>
			{#snippet day({ day, outsideMonth })}
				{@const balance = byDay.get(day.toString())}
				<Calendar.Day {...describe(balance)} class="data-selected:[&>span]:text-primary-foreground">
					{day.day}
					<!-- Only a day off target stands out. The rest with food get a dot, and an empty mark keeps
					     every number at the same height. Days of other months are marked in their own. -->
					<span
						class={cn(
							'grid h-3 place-items-center opacity-100!',
							balance?.status.kind === 'off-target' ? 'text-warning-ink' : 'text-muted-foreground'
						)}
					>
						{#if balance && !outsideMonth}
							{#if balance.status.kind === 'off-target'}
								<StatusIcon status={balance.status} strokeWidth={2.5} />
							{:else}
								<span class="size-1 rounded-full bg-current"></span>
							{/if}
						{/if}
					</span>
				</Calendar.Day>
			{/snippet}
			{#snippet weekSummary(week)}
				{@const average = averageBalance(week.map((day) => byDay.get(day.toString()) ?? null))}
				{#if average && average.goal !== null}
					{@const amount = signed(average.eaten - average.goal)}
					<!-- As high as a day's number, so the week reads as one line. -->
					<div
						class={cn(
							'flex h-(--cell-size) flex-col items-center justify-center gap-1 text-[0.6875rem] leading-none tabular-nums',
							average.status.kind === 'off-target' ? 'text-warning-ink' : 'text-muted-foreground'
						)}
					>
						<span class="sr-only">
							{m['foodDiary.calendar.weekAverage']({ average: amount })}
							{statusLabel(average.status)}
						</span>
						<span aria-hidden="true">{amount}</span>
						<span class="h-3"></span>
					</div>
				{/if}
			{/snippet}
		</Calendar.Calendar>
		{#if awayFromToday}
			<Button
				variant="ghost"
				class="mt-1 h-11 w-full text-muted-foreground"
				onclick={() => pick(today(getLocalTimeZone()))}
			>
				{m['foodDiary.headerToday']()}
			</Button>
		{/if}
	</Popover.Content>
</Popover.Root>
