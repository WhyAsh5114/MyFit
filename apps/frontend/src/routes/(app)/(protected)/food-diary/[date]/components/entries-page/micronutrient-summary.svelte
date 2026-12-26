<script lang="ts">
	import { Progress } from '#lib/components/ui/progress/index.js';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { MicronutrientRow } from '#lib/domain/nutrition/micronutrients.js';
	import { nutrientLabel } from '#lib/features/food-diary/_common/nutrients.js';
	import { formatAmount as format } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';

	type Props = { rows: MicronutrientRow[] };
	let { rows }: Props = $props();

	function unit(row: MicronutrientRow) {
		if (row.reference === null) return m['foodDiary.amountUnit']({ unit: row.unit });
		const args = { target: format(row.reference), unit: row.unit };
		// A ceiling's `≤` says it is a limit to stay under, in the width of one character.
		return row.limit === 'ceiling'
			? m['foodDiary.amountOfLimit'](args)
			: m['foodDiary.amountOfTarget'](args);
	}
</script>

<div class="flex w-full flex-col gap-2.5">
	<div class="grid grid-cols-2 gap-x-4 gap-y-2">
		{#each rows as row (row.key)}
			{@const over = row.status.kind === 'off-target'}
			{@const met = row.status.kind === 'on-target'}
			<!-- Too narrow for the name and value side by side (a 320px phone), the value goes under the
			     name, so neither is cut off. Each line has a fixed height, so a status icon never shifts it. -->
			<div class="@container flex min-w-0 flex-col gap-1">
				<div
					class="flex flex-col text-xs leading-4 @min-[10.5rem]:flex-row @min-[10.5rem]:items-center @min-[10.5rem]:justify-between @min-[10.5rem]:gap-1"
				>
					<span class="h-4 min-w-0 truncate text-muted-foreground">{nutrientLabel(row.key)}</span>
					<span
						class={cn(
							'flex h-4 shrink-0 items-center gap-0.5 tabular-nums',
							met && 'font-medium text-success-ink',
							over && 'font-medium text-warning-ink'
						)}
					>
						{#if met}
							<CheckIcon class="size-3 shrink-0" aria-label={m['foodDiary.micronutrientMet']()} />
						{:else if over}
							<ArrowUpIcon
								class="size-3 shrink-0"
								aria-label={m['foodDiary.micronutrientOver']()}
							/>
						{/if}
						<span>
							{format(row.amount)}<span class="font-normal text-muted-foreground">{unit(row)}</span>
						</span>
					</span>
				</div>
				<Progress
					value={row.reference === null ? 0 : Math.min(row.amount, row.reference)}
					max={row.reference || 1}
					class={cn(
						'h-1',
						over
							? '*:data-[slot=progress-indicator]:bg-warning'
							: '*:data-[slot=progress-indicator]:bg-muted-foreground'
					)}
					aria-label={nutrientLabel(row.key)}
				/>
			</div>
		{/each}
	</div>
	<p class="text-[0.6875rem] leading-snug text-muted-foreground">
		{m['foodDiary.micronutrientNote']()}
	</p>
</div>
