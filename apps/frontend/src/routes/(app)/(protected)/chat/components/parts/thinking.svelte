<!--
	@component
	The assistant is working and hasn't said what on. As tall as the line of steps that takes its place.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
</script>

<p role="status" class="-my-2.5 flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
	<Spinner />
	{m['chat.thinking']()}
</p>
