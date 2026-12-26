<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { m } from '#lib/paraglide/messages.js';
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{m['onboarding.redoTitle']()}</Card.Title>
		<Card.Description>{m['onboarding.redoDescription']()}</Card.Description>
		<Card.Action>
			<Button variant="outline" size="sm" href={resolve('onboarding?redo')}>
				{m['onboarding.start']()}
			</Button>
		</Card.Action>
	</Card.Header>
</Card.Root>
