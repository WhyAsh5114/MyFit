<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { saveBackup } from '#lib/services/account/backup.js';
	import { isShareCanceled } from '#lib/services/share-file.js';
	import { m } from '#lib/paraglide/messages.js';
	import posthog from 'posthog-js';

	let status = $state<'idle' | 'saving' | 'failed'>('idle');

	async function save() {
		status = 'saving';
		try {
			await saveBackup();
			posthog.capture('backup_saved');
			status = 'idle';
		} catch (error) {
			if (isShareCanceled(error)) {
				status = 'idle';
				return;
			}
			console.error('Could not save a backup', error);
			status = 'failed';
		}
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{m['backup.title']()}</Card.Title>
		<Card.Description>{m['backup.description']()}</Card.Description>
		<Card.Action>
			<Button variant="outline" size="sm" disabled={status === 'saving'} onclick={save}>
				{#if status === 'saving'}<Spinner />{/if}
				{m['backup.save']()}
			</Button>
		</Card.Action>
	</Card.Header>
	{#if status === 'failed'}
		<Card.Content>
			<p role="alert" class="text-sm text-destructive">{m['backup.failed']()}</p>
		</Card.Content>
	{/if}
</Card.Root>
