<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import DocLinks from './components/doc-links.svelte';
	import { docGroups } from './docs.js';
</script>

<header class="mb-2 flex flex-col gap-1">
	<h1 class="text-2xl font-semibold">{m['docs.title']()}</h1>
	<p class="text-sm text-muted-foreground">{m['docs.intro']()}</p>
</header>

{#each docGroups() as group (group.kind)}
	<section class="mt-2 flex flex-col gap-2">
		<h2 class="text-sm font-medium text-muted-foreground">{group.kind}</h2>
		<DocLinks pages={group.pages} />
	</section>
{/each}
