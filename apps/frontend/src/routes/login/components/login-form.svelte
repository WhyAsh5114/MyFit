<script lang="ts">
	import {
		FieldGroup,
		Field,
		FieldLabel,
		FieldDescription
	} from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { createMutation } from '@tanstack/svelte-query';
	import { authClient } from '#lib/clients/auth-client.js';
	import { toast } from 'svelte-sonner';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import * as m from '#lib/paraglide/messages.js';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import OtpCodeForm from './otp-code-form.svelte';
	import ResponsiveDialog from '#lib/components/responsive-dialog.svelte';
	import posthog from 'posthog-js';
	import { identifyAccount } from '#lib/services/analytics.js';
	import { settleSession } from '#lib/services/account/logout.js';
	import { localRedirect } from '#lib/services/account/redirect.js';
	import {
		discardLocalAccount,
		otherAccountWithUnsyncedData
	} from '#lib/services/account/account-db.js';

	let email = $state('');
	let otpMailSent = $state(false);
	// The account whose unsynced data this device holds, while a different email waits for approval.
	let otherAccountEmail = $state<string | null>(null);

	/** Where to go after signing in: the page a visitor was sent away from, or the dashboard. */
	function afterLogin() {
		const back = page.url.searchParams.get('redirect') ?? page.url.searchParams.get('callbackUrl');
		return localRedirect(back, page.url.origin);
	}

	onMount(() => {
		// A protected page sent the visitor here without saying so.
		if (page.url.searchParams.has('redirect')) {
			toast.info(m['account.loginToContinue']());
		}
	});

	/** Asks first when this email would replace another account's unsynced data on this device. */
	async function submitEmail(event: SubmitEvent) {
		event.preventDefault();
		try {
			otherAccountEmail = await otherAccountWithUnsyncedData(email);
			if (otherAccountEmail) return;
		} catch (cause) {
			console.error('Could not check the local account', cause);
		}
		sendOTPMutation.mutate(email);
	}

	/** Deletes the local account the user agreed to give up, so signing in as the new one finds nothing to ask about. */
	async function discardAndSendCode() {
		otherAccountEmail = null;
		try {
			await discardLocalAccount();
		} catch (cause) {
			toast.error(m['unknownErrorOccurred']());
			console.error('Could not discard the local account', cause);
			return;
		}
		sendOTPMutation.mutate(email);
	}

	const sendOTPMutation = createMutation(() => ({
		mutationKey: ['send-otp'],
		mutationFn: async (email: string) => {
			const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
			if (error) throw error;

			otpMailSent = true;
			return email;
		},
		onError: (error) => {
			toast.error(m['login.otpSendError']());
			console.error(error);
		}
	}));

	const verifyOTPMutation = createMutation(() => ({
		mutationKey: ['verify-otp'],
		mutationFn: async (otp: string) => {
			const { data, error } = await authClient.signIn.emailOtp({ email, otp });
			if (error) throw error;

			// Let the session store catch up, so the pages after the redirect see the new account.
			await settleSession();

			// The account root identifies it too, but maybe only after this event.
			identifyAccount(data.user.id);
			posthog.capture(data.user.name.trim() === '' ? 'user_signed_up' : 'user_logged_in');

			if (data.user.name.trim() === '') {
				goto(resolve('onboarding'), { replace: true });
				return data;
			}

			// eslint-disable-next-line svelte/no-navigation-without-resolve
			goto(afterLogin());
			return data;
		},
		onError: (error) => {
			toast.error(m['login.otpVerifyError']());
			console.error(error);
		}
	}));
</script>

{#if !otpMailSent}
	<form class="flex flex-col" onsubmit={submitEmail}>
		<FieldGroup>
			<div class="flex flex-col items-center gap-1 text-center">
				<h1 class="text-2xl font-bold">{m['login.otpTitle']()}</h1>
				<p class="text-sm text-balance text-muted-foreground">
					{m['login.otpDescription']()}
				</p>
			</div>
			<Field>
				<FieldLabel for="email">{m['login.emailLabel']()}</FieldLabel>
				<Input
					id="email"
					name="email"
					type="email"
					autocomplete="email"
					placeholder={m['login.emailPlaceholder']()}
					required
					bind:value={email}
				/>
			</Field>
			<Field>
				<Button type="submit" disabled={sendOTPMutation.isPending}>
					{#if sendOTPMutation.isPending}
						<Spinner />
					{:else}
						{m['login.continueButton']()}
					{/if}
				</Button>
			</Field>
			<div class="flex flex-col items-center gap-2">
				<FieldDescription class="text-center text-balance">
					{m['login.agreement']()}
				</FieldDescription>
				<div class="flex gap-6">
					<Button variant="link" size="sm" class="p-0 underline" href={resolve('terms-of-service')}>
						{m['legal.termsOfService']()}
					</Button>
					<Button variant="link" size="sm" class="p-0 underline" href={resolve('privacy-policy')}>
						{m['legal.privacyPolicy']()}
					</Button>
				</div>
			</div>
		</FieldGroup>
	</form>
{:else}
	<OtpCodeForm
		{email}
		verifying={verifyOTPMutation.isPending}
		resending={sendOTPMutation.isPending}
		onverify={(otp) => verifyOTPMutation.mutate(otp)}
		onresend={() =>
			sendOTPMutation.mutate(email, { onSuccess: () => toast.success(m['login.otpResent']()) })
		}
		onchangeemail={() => (otpMailSent = false)}
	/>
{/if}

{#if otherAccountEmail}
	<ResponsiveDialog
		title={m['account.otherAccountTitle']()}
		description={m['account.otherAccountDescription']({ email: otherAccountEmail })}
		closeLabel={m['account.otherAccountCancel']()}
		onclose={() => (otherAccountEmail = null)}
	>
		{#snippet footer()}
			<Button variant="destructive" onclick={discardAndSendCode}>
				{m['account.otherAccountDiscard']()}
			</Button>
		{/snippet}
	</ResponsiveDialog>
{/if}
