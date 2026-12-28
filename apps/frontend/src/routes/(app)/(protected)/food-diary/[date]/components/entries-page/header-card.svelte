<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date';
	import Button from '#lib/components/ui/button/button.svelte';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import type { DayBalance } from '#lib/domain/nutrition/calorie-balance.js';
	import { m } from '#lib/paraglide/messages.js';
	import DayPicker from './day-picker.svelte';

	type Props = {
		selectedDay: CalendarDate;
		/** The days with food in the month the calendar shows. */
		calendarBalances: DayBalance[];
	};
	let { selectedDay, calendarBalances }: Props = $props();

	function changeDay(days: number) {
		// The route changes the day once its data is loaded, so the date never leads its content.
		goto(resolve(`food-diary/${selectedDay.add({ days }).toString()}`));
	}

	function getRelativeDayLabel(date: CalendarDate) {
		const todayDate = today(getLocalTimeZone());
		const daysDiff = date.compare(todayDate);

		if (daysDiff === 0) return m['foodDiary.headerToday']();
		if (daysDiff === -1) return m['foodDiary.yesterday']();
		if (daysDiff === 1) return m['foodDiary.tomorrow']();
		if (daysDiff < -1) return m['foodDiary.daysAgo']({ count: Math.abs(daysDiff) });
		return m['foodDiary.inDays']({ count: daysDiff });
	}
</script>

<div class="mb-2 flex flex-col">
	<div class="flex w-full">
		<Button
			size="icon-sm"
			variant="secondary"
			onclick={() => changeDay(-1)}
			aria-label={m['foodDiary.previousDay']()}
		>
			<ChevronLeftIcon />
		</Button>
		<div class="grid grow place-items-center">
			<DayPicker
				{selectedDay}
				relativeDay={getRelativeDayLabel(selectedDay)}
				balances={calendarBalances}
			/>
		</div>
		<Button
			size="icon-sm"
			variant="secondary"
			onclick={() => changeDay(1)}
			aria-label={m['foodDiary.nextDay']()}
		>
			<ChevronRightIcon />
		</Button>
	</div>
</div>
