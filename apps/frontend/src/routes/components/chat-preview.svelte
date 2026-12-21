<script lang="ts">
	import { onMount } from 'svelte';
	import enLight from '#lib/assets/chat-en-light.png';
	import enDark from '#lib/assets/chat-en-dark.png';
	import hiLight from '#lib/assets/chat-hi-light.png';
	import hiDark from '#lib/assets/chat-hi-dark.png';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';

	const screenshots = {
		en: { light: enLight, dark: enDark },
		hi: { light: hiLight, dark: hiDark }
	};

	// Hydration keeps prerendered image URLs even when the visitor uses another language.
	let images = $state<(typeof screenshots)[keyof typeof screenshots]>();
	onMount(() => {
		images = screenshots[getLocale()];
	});
</script>

<figure class="flex w-full flex-col items-center rounded-xl border bg-muted/40 p-4 sm:p-5">
	<img
		class="w-full max-w-68 rounded-xl border dark:hidden"
		src={images?.light}
		width="780"
		height="1140"
		loading="lazy"
		alt={m['home.chatAlt']()}
	/>
	<img
		class="hidden w-full max-w-68 rounded-xl border dark:block"
		src={images?.dark}
		width="780"
		height="1140"
		loading="lazy"
		alt={m['home.chatAlt']()}
	/>
	<figcaption class="mt-3 text-center text-xs text-muted-foreground">
		{m['home.sampleChat']()}
	</figcaption>
</figure>
