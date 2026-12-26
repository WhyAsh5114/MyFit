<script lang="ts">
	import { Label } from '#lib/components/ui/label/index.js';
	import * as RadioGroup from '#lib/components/ui/radio-group/index.js';
	import type { Snippet } from 'svelte';

	/** A choice in a `RadioGroup` drawn as a button, for a few short options side by side. */
	type Props = { value: string; label: string; icon?: Snippet; id?: string; name?: string };
	let { value, label, icon, ...restProps }: Props = $props();
</script>

<Label
	class="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-4 py-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/10 has-data-[state=checked]:text-primary dark:bg-input/30 dark:has-data-[state=checked]:bg-primary/10"
>
	<RadioGroup.Item
		{...restProps}
		{value}
		class="absolute inset-0 size-full opacity-0"
		aria-label={label}
	/>
	{@render icon?.()}
	{label}
</Label>
