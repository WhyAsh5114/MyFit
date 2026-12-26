<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import type { DayShareSummary } from '#lib/domain/nutrition/share-summary.js';
	import { nutrientLabel } from '#lib/features/food-diary/_common/nutrients.js';
	import { formatAmount, formatNumber } from '#lib/format.js';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/utils.js';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { SharePrivacy } from '../share-types.js';

	type Props = {
		summary: DayShareSummary;
		privacy: SharePrivacy;
	};

	let { summary, privacy }: Props = $props();
</script>

<div class="flex flex-col gap-2">
	<div>
		<p class="label-mono">{m['foodDiary.share.micronutrients']()}</p>
		{#if summary.microFloors.total > 0}
			<p class="text-[19px] leading-tight font-semibold tracking-tight tabular-nums">
				{m['foodDiary.share.floorsMet']({
					met: formatNumber(summary.microFloors.met),
					total: formatNumber(summary.microFloors.total)
				})}
			</p>
		{:else}
			<p class="mt-0.5 text-xs whitespace-normal text-muted-foreground">
				{m['foodDiary.share.floorsHint']()}
			</p>
		{/if}
	</div>

	<Card.Root class="bg-card/80 p-2.5 backdrop-blur-sm">
		<div class="grid grid-cols-2 gap-x-3.5 gap-y-2">
			{#each summary.micronutrients as row (row.key)}
				{@const met = row.status.kind === 'on-target'}
				{@const over = row.status.kind === 'off-target'}
				<div class="flex min-w-0 flex-col gap-0.5">
					<div class="flex flex-col gap-0.5 text-[10px] leading-tight">
						<span class="truncate text-muted-foreground">{nutrientLabel(row.key)}</span>
						<span
							class={cn(
								'inline-flex items-center gap-0.5 font-medium whitespace-nowrap tabular-nums',
								met && 'text-success-ink',
								over && 'text-warning-ink'
							)}
						>
							{#if met}
								<CheckIcon class="size-2.5 shrink-0" aria-hidden="true" />
							{:else if over}
								<ArrowUpIcon class="size-2.5 shrink-0" aria-hidden="true" />
							{/if}
							<span>
								{formatAmount(row.amount)}{#if !privacy.hideTargets && row.reference !== null}
									<span class="font-normal text-muted-foreground">
										/{row.limit === 'ceiling' ? '≤' : ''}{formatAmount(row.reference)} {row.unit}
									</span>
								{:else}
									<span class="font-normal text-muted-foreground">{row.unit}</span>
								{/if}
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
								: met
									? '*:data-[slot=progress-indicator]:bg-success'
									: '*:data-[slot=progress-indicator]:bg-muted-foreground'
						)}
						aria-label={nutrientLabel(row.key)}
					/>
				</div>
			{/each}
		</div>
	</Card.Root>

	<p class="text-[9.5px] leading-tight whitespace-normal text-muted-foreground">
		{m['foodDiary.micronutrientNote']()}
	</p>
</div>
