<!--
	@component
	What a confirmed change did, one table row per entry or recipe.
-->
<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { Snippet } from 'svelte';

	type Props = { title: string; badge: string; children: Snippet };
	const { title, badge, children }: Props = $props();
</script>

<Card.Root size="sm" class="w-full max-w-sm shadow-sm">
	<Card.Header>
		<Card.Title>{title}</Card.Title>
		<Card.Action>
			<Badge variant="secondary"><CheckIcon /> {badge}</Badge>
		</Card.Action>
	</Card.Header>
	<Card.Content>
		<Table.Root class="text-xs">
			<Table.Body>
				{@render children()}
			</Table.Body>
		</Table.Root>
	</Card.Content>
</Card.Root>
