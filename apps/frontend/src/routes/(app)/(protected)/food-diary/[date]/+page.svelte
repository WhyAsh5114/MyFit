<script lang="ts">
	import BotMessageSquareIcon from '@lucide/svelte/icons/bot-message-square';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import ListOrderedIcon from '@lucide/svelte/icons/list-ordered';
	import ShareIcon from '@lucide/svelte/icons/share';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { parseSelectedDay } from '#lib/features/food-diary/_common/selected-day.js';
	import HeaderCard from './components/entries-page/header-card.svelte';
	import DaySummary from './components/entries-page/day-summary.svelte';
	import FoodEntries from './components/entries-page/food-entries.svelte';
	import ActivityEntries from './components/entries-page/activity-entries.svelte';
	import SyncHealthData from './components/entries-page/sync-health-data.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const selectedDay = $derived(parseSelectedDay(data.day));
</script>

<SyncHealthData
	{selectedDay}
	userId={data.ownerId}
	activityEntries={data.activityEntries}
	activityPreferences={data.activityPreferences}
	fixedActivity={data.fixedActivity}
	macroMetrics={data.macroMetrics}
/>

<HeaderCard {selectedDay} calendarBalances={data.calendarBalances} />

<ScrollArea type="scroll" class="min-h-0 w-full grow basis-0" viewportClass="scroll-fade-y">
	<div class="flex flex-col gap-4">
		<DaySummary
			foodEntries={data.foodEntries}
			activityEntries={data.activityEntries}
			{selectedDay}
			macroMetrics={data.macroMetrics}
			macroTargets={data.macroTargets}
			activityPreferences={data.activityPreferences}
			week={data.week}
		/>
		<div class="flex flex-col gap-2">
			<FoodEntries foodEntries={data.foodEntries} meals={data.meals} />
			<ActivityEntries
				activityEntries={data.activityEntries}
				macroMetrics={data.macroMetrics}
				macroTargets={data.macroTargets}
			/>
			<!-- The list's last row: its shape, without a card's fill, because it holds no food. -->
			<Item.Root variant="outline" class="min-h-12 rounded-lg px-4 py-0">
				{#snippet child({ props })}
					<a href={resolve(`food-diary/meals?date=${data.day}`)} {...props}>
						<ListOrderedIcon class="size-4 text-muted-foreground" />
						<Item.Title class="flex-1 text-muted-foreground">
							{m['foodDiary.editMeals']()}
						</Item.Title>
						<ChevronRightIcon class="size-4 text-muted-foreground" />
					</a>
				{/snippet}
			</Item.Root>
		</div>
	</div>
</ScrollArea>

<!-- Docked under the scrolling day, so the day's actions stay in reach of the thumb and never cover a
     meal, as a floating button would. -->
<div class="-mx-4 mt-auto grid grid-cols-[1fr_auto] gap-2 border-t px-4 pt-3">
	<Button href={resolve('chat')} class="h-11">
		{m['foodDiary.logWithChat']()}<BotMessageSquareIcon />
	</Button>
	<Button
		variant="outline"
		size="icon"
		href={resolve(`food-diary/${data.day}/share`)}
		aria-label={m['foodDiary.share.open']()}
		class="size-11"
	>
		<ShareIcon />
	</Button>
</div>
