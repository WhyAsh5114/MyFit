<!--
	@component
	Picks the meal an entry goes in. Without meals there is nothing to pick, so it says where meals
	come from.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Select from '#lib/components/ui/select/index.js';
	import { resolve } from '$app/paths';
	import GroupIcon from '@lucide/svelte/icons/group';
	import { cn } from '#lib/utils.js';
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';

	type Props = {
		mealId: string | null;
		/** Draws the picker as the heading of a list, without a box. */
		inline?: boolean;
		disabled?: boolean;
	};
	let { mealId = $bindable(), inline = false, disabled = false }: Props = $props();

	const context = getChatPageContext();
	const mealName = $derived(context.meals.find((meal) => meal.id === mealId)?.name);
</script>

{#if context.meals.length > 0}
	<Select.Root
		type="single"
		value={mealId ?? undefined}
		onValueChange={(value) => (mealId = value || null)}
		allowDeselect
		{disabled}
	>
		<Select.Trigger
			class={cn(
				'min-h-11',
				inline
					? 'min-w-0 border-transparent bg-transparent px-0 font-semibold dark:bg-transparent dark:hover:bg-transparent'
					: 'w-full'
			)}
			aria-label={m['foodDiary.entryMeal']()}
		>
			{#if !inline}<GroupIcon class="size-4 text-muted-foreground" />{/if}
			<span class="min-w-0 flex-1 truncate text-start">{mealName ?? m['chat.noMeal']()}</span>
		</Select.Trigger>
		<Select.Content>
			<Select.Group>
				{#each context.meals as meal (meal.id)}
					<Select.Item value={meal.id} label={meal.name}>{meal.name}</Select.Item>
				{/each}
			</Select.Group>
		</Select.Content>
	</Select.Root>
{:else}
	<div class="flex items-center gap-2 text-muted-foreground">
		<GroupIcon class="size-4 shrink-0" />
		<span class="flex-1">{m['chat.noMealsYet']()}</span>
		<Button variant="link" class="h-11 px-0" href={resolve('/(app)/(protected)/food-diary/meals')}>
			{m['chat.setUpMeals']()}
		</Button>
	</div>
{/if}
