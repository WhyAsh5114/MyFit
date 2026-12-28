<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as Attachment from '#lib/components/ui/attachment/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import Spinner from '#lib/components/ui/spinner/spinner.svelte';
	import { dev } from '$app/env';
	import CameraIcon from '@lucide/svelte/icons/camera';
	import ClipboardCopyIcon from '@lucide/svelte/icons/clipboard-copy';
	import FileIcon from '@lucide/svelte/icons/file';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SendIcon from '@lucide/svelte/icons/send';
	import SquareIcon from '@lucide/svelte/icons/square';
	import XIcon from '@lucide/svelte/icons/x';
	import type { MyUIMessage } from '@myfit/api';
	import imageCompression from 'browser-image-compression';
	import posthog from 'posthog-js';
	import { toast } from 'svelte-sonner';
	import { CHAT_IMAGE_URL_PREFIX, CHAT_IMAGES_PER_MESSAGE } from '@myfit/shared/constants';
	import { useUploadChatImage } from '#lib/features/assistant/chat-image/mutations/upload.js';
	import PhotoViewer from './photo-viewer.svelte';
	import { getChatPageContext } from './chat.svelte';

	/** A photo being attached. `id` is set once object storage has it; the message refers to it by id. */
	type Image = {
		key: string;
		name: string;
		mediaType: string;
		previewUrl?: string;
		id?: string;
	};

	const context = getChatPageContext();
	const chat = $derived(context.session.chat);
	const uploadImage = useUploadChatImage();

	let input = $state('');
	let images = $state<Image[]>([]);
	let fileInput: HTMLInputElement;
	let cameraInput: HTMLInputElement;

	const busy = $derived(chat.status === 'submitted' || chat.status === 'streaming');
	const canSend = $derived(
		!busy && images.every((image) => image.id) && (input.trim() !== '' || images.length > 0)
	);

	/** Attaches each photo in `files`, up to the most one message can carry. */
	function attach(files: File[]) {
		const room = CHAT_IMAGES_PER_MESSAGE - images.length;
		if (files.length > room) toastFull();
		for (const file of files.slice(0, Math.max(0, room))) void attachOne(file);
	}

	function toastFull() {
		toast.error(m['chat.tooManyImages']({ count: CHAT_IMAGES_PER_MESSAGE }));
	}

	async function attachOne(file: File) {
		const key = crypto.randomUUID();
		// Undefined once the user removes the photo, so a slow upload can't bring it back.
		const current = () => images.find((image) => image.key === key);
		images.push({ key, name: file.name, mediaType: file.type });
		try {
			const compressed = await imageCompression(file, {
				maxSizeMB: 1,
				maxWidthOrHeight: 1024,
				useWebWorker: true,
				fileType: 'image/jpeg'
			});
			const compressing = current();
			if (!compressing) return;
			compressing.mediaType = 'image/jpeg';
			compressing.previewUrl = URL.createObjectURL(compressed);
			const { id } = await uploadImage.mutateAsync(compressed);
			const uploading = current();
			if (!uploading) return;
			uploading.id = id;
			posthog.capture('chat_image_attached');
		} catch (error) {
			if (!current()) return;
			remove(key);
			toast.error(m['chat.attachFailed']());
			console.error('Failed to attach image:', error);
		}
	}

	function remove(key: string) {
		images = images.filter((image) => image.key !== key);
	}

	function pick(input: HTMLInputElement) {
		if (images.length >= CHAT_IMAGES_PER_MESSAGE) return toastFull();
		input.click();
	}

	function onPicked(event: Event & { currentTarget: HTMLInputElement }) {
		const target = event.currentTarget;
		const files = Array.from(target.files ?? []);
		target.value = '';
		attach(files);
	}

	/** On Android, a photo from the keyboard arrives here too (`ImagePasteWebView.java`). */
	function onPaste(event: ClipboardEvent) {
		const data = event.clipboardData;
		// Text copied from a document can carry a picture of itself: that is a text paste.
		if (!data || data.getData('text/plain')) return;
		const files = Array.from(data.files).filter((file) => file.type.startsWith('image/'));
		if (files.length === 0) return;
		event.preventDefault();
		attach(files);
	}

	function copyChat() {
		navigator.clipboard.writeText(JSON.stringify(chat.messages, null, 2));
		toast.success(m['chat.copied']());
	}

	function send() {
		if (!canSend) return;

		const parts: MyUIMessage['parts'] = [];
		for (const image of images) {
			parts.push({
				type: 'file',
				mediaType: image.mediaType,
				url: `${CHAT_IMAGE_URL_PREFIX}${image.id}`
			});
		}
		if (input.trim()) parts.push({ type: 'text', text: input.trim() });

		posthog.capture('chat_message_sent', {
			has_image: images.length > 0,
			message_length: input.trim().length
		});
		void context.session.send({ role: 'user', parts });
		input = '';
		images = [];
	}
</script>

<input
	bind:this={cameraInput}
	type="file"
	accept="image/*"
	capture="environment"
	class="hidden"
	onchange={onPicked}
/>
<input
	bind:this={fileInput}
	type="file"
	accept="image/*"
	multiple
	class="hidden"
	onchange={onPicked}
/>

<InputGroup.Root>
	{#if images.length > 0}
		<InputGroup.Addon align="block-start">
			<Attachment.Group class="w-full">
				{#each images as image (image.key)}
					<Attachment.Root size="sm" state={image.id ? 'done' : 'processing'}>
						<Attachment.Media variant="image">
							{#if image.previewUrl}
								<img src={image.previewUrl} alt="" class="size-full object-cover" />
							{:else}
								<Spinner />
							{/if}
						</Attachment.Media>
						<Attachment.Content>
							<Attachment.Title class="max-w-40 truncate">{image.name}</Attachment.Title>
						</Attachment.Content>
						{#if image.previewUrl}
							<PhotoViewer id={image.key} src={image.previewUrl} />
						{/if}
						<Attachment.Actions>
							<Attachment.Action
								aria-label={m['chat.removeImage']({ name: image.name })}
								onclick={() => remove(image.key)}
							>
								<XIcon />
							</Attachment.Action>
						</Attachment.Actions>
					</Attachment.Root>
				{/each}
			</Attachment.Group>
		</InputGroup.Addon>
	{/if}
	<!-- Enter adds a line; only the Send button sends (DESIGN.md, Chat). -->
	<InputGroup.Textarea
		bind:value={input}
		placeholder={m['chat.placeholder']()}
		class="max-h-40"
		onpaste={onPaste}
	/>
	<InputGroup.Addon align="block-end" class="gap-3">
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<InputGroup.Button
						variant="outline"
						class="rounded-full"
						size="icon-sm"
						aria-label={m['chat.attachImage']()}
						{...props}
					>
						<PlusIcon />
					</InputGroup.Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start">
				<DropdownMenu.Group>
					<DropdownMenu.Item onclick={() => pick(cameraInput)}>
						<CameraIcon />
						{m['chat.camera']()}
					</DropdownMenu.Item>
					<DropdownMenu.Item onclick={() => pick(fileInput)}>
						<FileIcon />
						{m['chat.file']()}
					</DropdownMenu.Item>
				</DropdownMenu.Group>
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		{#if dev}
			<InputGroup.Button
				variant="ghost"
				size="icon-sm"
				aria-label={m['chat.copy']()}
				disabled={chat.messages.length === 0}
				onclick={copyChat}
			>
				<ClipboardCopyIcon />
			</InputGroup.Button>
		{/if}

		{#if busy}
			<InputGroup.Button
				class="ml-auto rounded-full"
				size="icon-sm"
				aria-label={m['chat.stop']()}
				onclick={() => chat.stop()}
			>
				<SquareIcon />
			</InputGroup.Button>
		{:else}
			<InputGroup.Button
				class="ml-auto rounded-full"
				size="icon-sm"
				aria-label={m['chat.send']()}
				disabled={!canSend}
				onclick={send}
			>
				<SendIcon />
			</InputGroup.Button>
		{/if}
	</InputGroup.Addon>
</InputGroup.Root>
