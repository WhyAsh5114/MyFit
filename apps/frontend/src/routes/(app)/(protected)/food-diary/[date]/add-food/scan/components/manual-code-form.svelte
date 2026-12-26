<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		/** A lookup is running, so the form waits for it. */
		searching: boolean;
		onsearch: (code: string) => void;
	};
	let { searching, onsearch }: Props = $props();

	let code = $state<number>();

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!code) return;
		onsearch(code.toString());
	}
</script>

<!-- For a barcode the camera can't read: typed in, then looked up the same way. -->
<form class="contents" onsubmit={submit}>
	<InputGroup.Root>
		<InputGroup.Addon>
			<SearchIcon />
		</InputGroup.Addon>
		<InputGroup.Input
			type="number"
			inputmode="numeric"
			placeholder={m['foodDiary.enterCodeManually']()}
			required
			bind:value={code}
			disabled={searching}
		/>
		<InputGroup.Addon align="inline-end">
			<InputGroup.Button
				variant="secondary"
				size="sm"
				type="submit"
				aria-label={m['foodDiary.submitManualCode']()}
				disabled={searching}
			>
				{#if searching}
					<Spinner />
				{:else}
					{m['foodDiary.search']()}
				{/if}
			</InputGroup.Button>
		</InputGroup.Addon>
	</InputGroup.Root>
</form>
