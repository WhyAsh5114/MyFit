<!--
	@component
	Says on a proposal why it can't be confirmed as it is.
-->
<script lang="ts">
	import * as Item from '#lib/components/ui/item/index.js';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';

	const { message }: { message: string } = $props();
</script>

<Item.Root
	variant="outline"
	size="xs"
	role="status"
	class="flex-nowrap items-start border-warning-ink/25 bg-warning/10 text-warning-ink"
>
	<Item.Media variant="icon" class="mt-0.5 text-warning-ink">
		<TriangleAlertIcon />
	</Item.Media>
	<Item.Content>
		<Item.Description class="line-clamp-none text-xs text-warning-ink">{message}</Item.Description>
	</Item.Content>
</Item.Root>
