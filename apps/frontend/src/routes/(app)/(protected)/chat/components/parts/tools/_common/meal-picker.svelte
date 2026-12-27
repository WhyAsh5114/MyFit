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
	import { getChatPageContext } from '#routes/(app)/(protected)/chat/components/chat.svelte.js';

	let { mealId = $bindable() }: { mealId: string | null } = $props();

	const context = getChatPageContext();
	const mealName = $derived(context.meals.find((meal) => meal.id === mealId)?.name);
</script>

{#if context.meals.length > 0}
	<Select.Root
		type="single"
		value={mealId ?? undefined}
		onValueChange={(value) => (mealId = value || null)}
		allowDeselect
	>
		<Select.Trigger class="min-h-11 w-full" aria-label={m['foodDiary.entryMeal']()}>
			<GroupIcon class="size-4 text-muted-foreground" />
			<span class="flex-1 text-start">{mealName ?? m['chat.noMeal']()}</span>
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
