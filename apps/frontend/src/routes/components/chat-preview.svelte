<script lang="ts">
	import chatDark from '#lib/assets/chat-en-dark.png';
	import chatLight from '#lib/assets/chat-en-light.png';
	import { m } from '#lib/paraglide/messages.js';
</script>

<figure class="flex w-full flex-col items-center rounded-xl border bg-muted/40 p-4 sm:p-5">
	<img
		class="w-full max-w-68 rounded-xl border dark:hidden"
		src={chatLight}
		width="780"
		height="1140"
		loading="lazy"
		alt={m['home.chatAlt']()}
	/>
	<img
		class="hidden w-full max-w-68 rounded-xl border dark:block"
		src={chatDark}
		width="780"
		height="1140"
		loading="lazy"
		alt={m['home.chatAlt']()}
	/>
	<figcaption class="mt-3 text-center text-xs text-muted-foreground">
		{m['home.sampleChat']()}
	</figcaption>
</figure>
