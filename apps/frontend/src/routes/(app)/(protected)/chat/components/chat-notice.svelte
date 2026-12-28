<!-- What the chat sends, and to whom. It takes the place of the conversation until the user agrees. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Item from '#lib/components/ui/item/index.js';
	import { m } from '#lib/paraglide/messages.js';
	import BotMessageSquareIcon from '@lucide/svelte/icons/bot-message-square';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import SendIcon from '@lucide/svelte/icons/send';

	let { onagree }: { onagree: () => void } = $props();

	const facts = [
		{
			icon: SendIcon,
			title: m['chat.noticeSentTitle'](),
			description: m['chat.noticeSent']()
		},
		{
			icon: GlobeIcon,
			title: m['chat.noticeSearchTitle'](),
			description: m['chat.noticeSearch']()
		},
		{
			icon: EyeOffIcon,
			title: m['chat.noticeNotSentTitle'](),
			description: m['chat.noticeNotSent']()
		}
	];
</script>

<Empty.Root class="px-0">
	<Empty.Header>
		<Empty.Media variant="icon">
			<BotMessageSquareIcon />
		</Empty.Media>
		<Empty.Title>{m['chat.noticeTitle']()}</Empty.Title>
		<Empty.Description>{m['chat.noticeDescription']()}</Empty.Description>
	</Empty.Header>
	<Empty.Content class="text-start text-pretty">
		<div class="w-full rounded-lg border bg-card">
			{#each facts as fact (fact.title)}
				<Item.Root class="flex-nowrap rounded-none border-0 border-border not-last:border-b">
					<Item.Media variant="icon" class="text-muted-foreground">
						<fact.icon />
					</Item.Media>
					<Item.Content>
						<Item.Title>{fact.title}</Item.Title>
						<Item.Description class="line-clamp-none">{fact.description}</Item.Description>
					</Item.Content>
				</Item.Root>
			{/each}
		</div>
		<Button class="h-11 w-full" onclick={onagree}>{m['chat.noticeAgree']()}</Button>
		<Button variant="outline" class="h-11 w-full" href={resolve('/(app)/privacy-policy')}>
			{m['chat.noticePolicy']()}
		</Button>
	</Empty.Content>
</Empty.Root>
