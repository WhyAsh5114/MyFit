<script lang="ts">
	import {
		FieldGroup,
		Field,
		FieldLabel,
		FieldDescription
	} from '#lib/components/ui/field/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import * as InputOTP from '#lib/components/ui/input-otp/index.js';
	import * as m from '#lib/paraglide/messages.js';

	type Props = {
		/** Where the code went. */
		email: string;
		verifying: boolean;
		resending: boolean;
		onverify: (otp: string) => void;
		onresend: () => void;
		onchangeemail: () => void;
	};
	let { email, verifying, resending, onverify, onresend, onchangeemail }: Props = $props();

	let otp = $state('');
</script>

<!-- The second login step: the code from the email. -->
<form
	class="flex flex-col"
	onsubmit={(event) => {
		// Without this the browser submits the form as a navigation, which drops the page the visitor asked for.
		event.preventDefault();
		onverify(otp);
	}}
>
	<FieldGroup>
		<div class="flex flex-col items-center gap-1 text-center">
			<h1 class="text-2xl font-bold">{m['login.otpVerifyTitle']()}</h1>
			<p class="text-sm text-balance text-muted-foreground">
				{m['login.otpVerifyDescription']({ email })}
			</p>
		</div>
		<Field>
			<FieldLabel for="otp" class="sr-only">{m['login.otpCodeLabel']()}</FieldLabel>
			<InputOTP.Root maxlength={6} id="otp" required class="justify-center" bind:value={otp}>
				{#snippet children({ cells })}
					{#each [0, 2, 4] as start (start)}
						{#if start > 0}
							<InputOTP.Separator />
						{/if}
						<InputOTP.Group
							class="gap-2 *:data-[slot=input-otp-slot]:rounded-md *:data-[slot=input-otp-slot]:border"
						>
							{#each cells.slice(start, start + 2) as cell (cell)}
								<InputOTP.Slot {cell} />
							{/each}
						</InputOTP.Group>
					{/each}
				{/snippet}
			</InputOTP.Root>
			<FieldDescription class="text-center">
				{m['login.otpCodeDescription']()}
			</FieldDescription>
		</Field>
		<Button type="submit" disabled={verifying}>
			{#if verifying}
				<Spinner />
			{:else}
				{m['login.verifyButton']()}
			{/if}
		</Button>
		<FieldDescription class="text-center font-normal">
			{m['login.otpResendPrompt']()}
			<Button
				variant="link"
				size="sm"
				class="p-0 underline"
				disabled={resending}
				onclick={onresend}
			>
				{m['login.otpResendButton']()}
			</Button>

			<br />
			{m['login.otpChangePrompt']()}
			<Button variant="link" size="sm" class="p-0 underline" onclick={onchangeemail}>
				{m['login.otpChangeButton']()}
			</Button>
		</FieldDescription>
	</FieldGroup>
</form>
