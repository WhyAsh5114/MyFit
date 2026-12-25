<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Bubble from '#lib/components/ui/bubble/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { activityFormToActivityEntry } from '#lib/features/food-diary/activity-entry/model/mapper.js';
	import { useCreateActivityEntry } from '#lib/features/food-diary/activity-entry/mutations/create.js';
	import { CheckIcon, FlameIcon, XIcon } from '@lucide/svelte';
	import type { MyUIMessage } from '@myfit/api';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';
	import {
		parseLocalDateTime,
		whenLabel
	} from '#lib/features/assistant/tools/_common/local-time.js';
	import { areStepsCounted } from '#lib/features/assistant/tools/activity-entry/create.js';
	import { formatNumber } from '#lib/format.js';

	type CreateActivityEntryPart = Extract<
		MyUIMessage['parts'][number],
		{ type: 'tool-createActivityEntry' }
	>;
	const { part, active }: { part: CreateActivityEntryPart; active: boolean } = $props();

	/** Still waiting on a choice, but the user has typed something else instead. */
	const skipped = $derived(part.state === 'input-available' && !active);
	const asking = $derived(part.state === 'input-available' && active);

	const context = getChatPageContext();
	const createActivityEntry = useCreateActivityEntry();

	/** When the model says it was done, or `null` for "now", which is fixed when the user logs it. */
	const performedAt = $derived(parseLocalDateTime(part.input?.performedAt));

	/** The same reminder as on Add activity. The card doesn't wait for it, or fail without it. */
	const stepsCounted = $derived(
		asking && areStepsCounted(context.session.userId, performedAt ?? new Date()).catch(() => false)
	);

	async function log() {
		if (part.state !== 'input-available') return;
		const { name, calories } = part.input;
		try {
			await createActivityEntry.mutateAsync(
				activityFormToActivityEntry(
					{ name, calories },
					performedAt ?? new Date(),
					context.session.userId
				)
			);
		} catch {
			// The mutation already showed a toast, and the card stays open so the user can retry.
			return;
		}
		await context.session.answer({
			tool: 'createActivityEntry',
			toolCallId: part.toolCallId,
			output: { logged: true }
		});
	}

	function cancel() {
		void context.session.answer({
			tool: 'createActivityEntry',
			toolCallId: part.toolCallId,
			output: { logged: false }
		});
	}
</script>

{#if part.state === 'input-streaming'}
	<Bubble.Root variant="ghost">
		<Bubble.Content class="flex items-center gap-2 text-muted-foreground">
			<Spinner />
			{m['chat.preparingActivity']()}
		</Bubble.Content>
	</Bubble.Root>
{:else if part.state === 'input-available' || part.state === 'output-available'}
	<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
		<Card.Header>
			<Card.Title class="wrap-anywhere">{part.input.name}</Card.Title>
			{#if performedAt}
				<Card.Description>{whenLabel(performedAt)}</Card.Description>
			{/if}
			{#if part.state === 'output-available' || skipped}
				<Card.Action>
					{#if part.state === 'output-available' && part.output.logged}
						<Badge variant="secondary"><CheckIcon /> {m['chat.logged']()}</Badge>
					{:else if skipped}
						<Badge variant="outline"><XIcon /> {m['chat.skipped']()}</Badge>
					{:else}
						<Badge variant="outline"><XIcon /> {m['chat.cancelled']()}</Badge>
					{/if}
				</Card.Action>
			{/if}
		</Card.Header>
		<Card.Content class="flex flex-col gap-2">
			<p class="flex items-center gap-2">
				<FlameIcon class="size-4 text-muted-foreground" />
				<span class="text-muted-foreground">{m['foodDiary.activityCalories']()}</span>
				<span class="ml-auto font-medium tabular-nums">
					{formatNumber(part.input.calories)} kcal
				</span>
			</p>
			{#await stepsCounted then counted}
				{#if counted}
					<p class="text-muted-foreground">{m['foodDiary.activityStepsCounted']()}</p>
				{/if}
			{/await}
		</Card.Content>
		{#if asking}
			<Card.Footer class="grid grid-cols-2 gap-2">
				<Button
					variant="outline"
					class="min-h-11"
					disabled={createActivityEntry.isPending}
					onclick={cancel}
				>
					{m['common.cancel']()}
				</Button>
				<Button class="min-h-11" disabled={createActivityEntry.isPending} onclick={log}>
					{#if createActivityEntry.isPending}<Spinner />{:else}{m['common.log']()}{/if}
				</Button>
			</Card.Footer>
		{/if}
	</Card.Root>
{:else if part.state === 'output-error'}
	<Bubble.Root variant="destructive">
		<Bubble.Content>{m['chat.createActivityFailed']()}</Bubble.Content>
	</Bubble.Root>
{/if}
