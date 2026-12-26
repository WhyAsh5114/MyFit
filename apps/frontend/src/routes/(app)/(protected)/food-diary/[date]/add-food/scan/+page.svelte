<script lang="ts">
	import { BarqodeStream, type DetectedBarcode } from 'barqode';
	import { toast } from 'svelte-sonner';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import ZapOffIcon from '@lucide/svelte/icons/zap-off';
	import Skeleton from '#lib/components/ui/skeleton/skeleton.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { pickBestCamera } from './components/pick-camera.js';
	import ManualCodeForm from './components/manual-code-form.svelte';
	import ScanViewfinder from './components/scan-viewfinder.svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { useNutritionDataByCode } from '#lib/features/food-diary/nutrition-data/queries/get-by-code.js';
	import Separator from '#lib/components/ui/separator/separator.svelte';
	import posthog from 'posthog-js';

	let constraintOptions: { label: string; constraints: MediaTrackConstraints }[] = $state([]);
	let selectedConstraintsValue = $state<string>();
	let selectedConstraint = $derived(
		constraintOptions.find(({ label }) => label === selectedConstraintsValue)
	);

	let torch = $state(false);
	let torchSupported = $state<boolean>();

	let codeToSearch = $state('');

	const nutritionDataByCode = useNutritionDataByCode(() => codeToSearch);

	async function initializeCameraOptions() {
		// Asking is what unlocks the camera labels. Stop the stream at once, or the camera stays on.
		const permission = await navigator.mediaDevices.getUserMedia({ video: true });
		permission.getTracks().forEach((track) => track.stop());
		const devices = await navigator.mediaDevices.enumerateDevices();
		const videoDevices = devices.filter(({ kind }) => kind === 'videoinput');

		if (videoDevices.length === 0) {
			toast.error(m['foodDiary.noCamerasFound']());
			return false;
		}

		const bestCamera = await pickBestCamera(videoDevices);

		constraintOptions = videoDevices.map(({ deviceId, label }) => ({
			label: label.replace(/\s*\([^)]*\)$/, ''),
			constraints: { deviceId }
		}));

		selectedConstraintsValue = bestCamera.label.replace(/\s*\([^)]*\)$/, '');
		return true;
	}

	$effect(() => {
		posthog.capture('barcode_scan_initiated');
		initializeCameraOptions().catch((e) => {
			toast.error(m['foodDiary.cameraAccessError']());
			console.error(e);
		});
	});

	function onCameraOn(capabilities: MediaTrackCapabilities) {
		torchSupported = 'torch' in capabilities;
	}

	function onDetect(detectedCodes: DetectedBarcode[]) {
		const detectedCode = detectedCodes[0].rawValue;
		posthog.capture('barcode_scanned', { method: 'camera' });
		codeToSearch = detectedCode;
	}

	function searchManualCode(code: string) {
		posthog.capture('barcode_scanned', { method: 'manual' });
		codeToSearch = code;
	}

	// Retries have run out by the time `isError` is set, so this toasts once per failed code.
	$effect(() => {
		if (nutritionDataByCode.isError) toast.error(m['foodDiary.foodFetchFailed']());
	});

	$effect(() => {
		if (nutritionDataByCode.isSuccess && nutritionDataByCode.data) {
			if (nutritionDataByCode.data.length === 0) {
				toast.error(m['foodDiary.noItemFoundForCode']());
				return;
			}

			// Defaulting to first item in case multiple items are returned for the same code, which can happen with some APIs
			// Most of the time, barcodes will be unique. In the future, can add a dialog to let users choose if multiple items are returned.
			const nutritionData = nutritionDataByCode.data[0];
			// The query carries the meal the scan started from.
			goto(
				resolve(`food-diary/${page.params.date}/add-food/${nutritionData.id}${page.url.search}`)
			);
		}
	});
</script>

{#if selectedConstraintsValue === undefined}
	<Empty.Root class="h-full">
		<Empty.Header>
			<Empty.Media variant="icon">
				<Spinner />
			</Empty.Media>
			<Empty.Title>
				{m['foodDiary.initializingCamera']()}
			</Empty.Title>
			<Empty.Description>
				{m['foodDiary.initializingCameraDescription']()}
			</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	<!-- Edge to edge across the page's gutters; `w-screen` would run past the content column on a wide screen. -->
	<div class="relative -mx-4 h-full w-[calc(100%+2rem)] grow">
		<BarqodeStream
			{onDetect}
			{onCameraOn}
			{torch}
			constraints={selectedConstraint?.constraints}
			onError={(err) => toast.error(m['foodDiary.scanError'](), { description: err.message })}
			formats={['ean_13', 'ean_8', 'upc_a']}
		/>
		<Button
			class="absolute top-4 right-4 z-10 rounded-full"
			size="icon-lg"
			variant="secondary"
			aria-label={m['foodDiary.toggleFlashlight']()}
			onclick={() => (torch = !torch)}
			disabled={!torchSupported}
		>
			{#if torch}
				<ZapIcon />
			{:else}
				<ZapOffIcon />
			{/if}
		</Button>

		<ScanViewfinder />
	</div>
{/if}

<Card.Root class="z-10 -mx-4 -my-4 rounded-none">
	<Card.Content>
		{#if selectedConstraintsValue === undefined}
			<Skeleton class="h-9 w-full bg-secondary" />
		{:else}
			<Select.Root type="single" bind:value={selectedConstraintsValue}>
				<Select.Trigger class="w-full">
					<span class="truncate">
						{selectedConstraintsValue}
					</span>
				</Select.Trigger>
				<Select.Content align="start">
					{#each constraintOptions as option (option.label)}
						<Select.Item value={option.label}>
							{option.label}
						</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		{/if}
		<Separator class="my-4" />
		<ManualCodeForm searching={nutritionDataByCode.isFetching} onsearch={searchManualCode} />
	</Card.Content>
</Card.Root>
