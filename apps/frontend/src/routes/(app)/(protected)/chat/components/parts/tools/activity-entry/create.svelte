<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { activityFormToActivityEntry } from '#lib/features/food-diary/activity-entry/model/mapper.js';
	import { useCreateActivityEntry } from '#lib/features/food-diary/activity-entry/mutations/create.js';
	import FlameIcon from '@lucide/svelte/icons/flame';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { areStepsCounted } from '#lib/features/assistant/tools/activity-entry/create.js';
	import { formatNumber } from '#lib/format.js';
	import type { MyUITools } from '@myfit/api';
	import CreateStates from '../_common/create-states.svelte';
	import ProposalCard from '../_common/proposal-card.svelte';
	import type { ToolPart } from '../tool-part.js';

	const { part, active }: { part: ToolPart<'createActivityEntry'>; active: boolean } = $props();

	const context = getChatPageContext();
	const createActivityEntry = useCreateActivityEntry();

	/** When the model says it was done, or `null` for "now", which is fixed when the user logs it. */
	const performedAt = $derived(parseLocalDateTime(part.input?.performedAt));

	/** The same reminder as on Add activity. The card doesn't wait for it, or fail without it. */
	const stepsCounted = $derived(
		part.state === 'input-available' &&
			active &&
			areStepsCounted(context.session.userId, performedAt ?? new Date()).catch(() => false)
	);

	const log = ({ name, calories }: MyUITools['createActivityEntry']['input']) =>
		context.session.confirm({
			tool: 'createActivityEntry',
			toolCallId: part.toolCallId,
			write: () =>
				createActivityEntry.mutateAsync(
					activityFormToActivityEntry(
						{ name, calories },
						performedAt ?? new Date(),
						context.session.userId
					)
				),
			output: () => ({ logged: true })
		});

	const cancel = () =>
		context.session.answer({
			tool: 'createActivityEntry',
			toolCallId: part.toolCallId,
			output: { logged: false }
		});
</script>

<CreateStates
	{part}
	{active}
	isDone={(output) => output.logged}
	text={{ preparing: m['chat.preparingActivity'](), failed: m['chat.createActivityFailed']() }}
>
	{#snippet card(activity, status)}
		<ProposalCard
			title={activity.name}
			description={performedAt ? whenLabel(performedAt) : undefined}
			confirmLabel={m['common.log']()}
			doneLabel={m['chat.logged']()}
			pending={createActivityEntry.isPending}
			{status}
			onconfirm={() => log(activity)}
			oncancel={cancel}
		>
			<p class="flex items-center gap-2">
				<FlameIcon class="size-4 text-muted-foreground" />
				<span class="text-muted-foreground">{m['foodDiary.activityCalories']()}</span>
				<span class="ml-auto font-medium tabular-nums">{formatNumber(activity.calories)} kcal</span>
			</p>
			{#await stepsCounted then counted}
				{#if counted}
					<p class="text-muted-foreground">{m['foodDiary.activityStepsCounted']()}</p>
				{/if}
			{/await}
		</ProposalCard>
	{/snippet}
</CreateStates>
