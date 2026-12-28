import type { MyUIMessage } from '@myfit/api';
import { isToolUIPart } from 'ai';
import { isLookup } from './group-parts.js';

/** The longest title a chat gets from its first message. */
const TITLE_LENGTH = 60;

/** A chat's title: the start of its first typed message, or `null` before there is one. */
export function chatTitle(messages: MyUIMessage[]): string | null {
	for (const message of messages) {
		if (message.role !== 'user') continue;
		const text = message.parts
			.flatMap((part) => (part.type === 'text' ? [part.text] : []))
			.join(' ')
			.replace(/\s+/g, ' ')
			.trim();
		if (!text) continue;
		return text.length > TITLE_LENGTH ? `${text.slice(0, TITLE_LENGTH - 1).trimEnd()}…` : text;
	}
	return null;
}

/**
 * The messages to send again after a reply failed. A reply is kept up to its last answered tool
 * call: the user may have confirmed that call and the app written it, so the model must not forget
 * it and propose it again. What came after it, or a reply without one, is dropped.
 */
export function messagesToRetry(messages: MyUIMessage[]): MyUIMessage[] {
	const last = messages.at(-1);
	if (last?.role !== 'assistant') return messages;
	const earlier = messages.slice(0, -1);
	const answered = last.parts.findLastIndex(
		(part) =>
			isToolUIPart(part) && (part.state === 'output-available' || part.state === 'output-error')
	);
	if (answered === -1) return earlier;
	return [...earlier, { ...last, parts: last.parts.slice(0, answered + 1) }];
}

/**
 * Whether a reply can be thrown away and asked for again. Not once it has a card: the user may have
 * confirmed it, and a model that forgot it would propose the same change twice.
 */
export function canRegenerate(reply: MyUIMessage): boolean {
	return !reply.parts.some((part) => isToolUIPart(part) && !isLookup(part));
}

/**
 * A message's parts as plain JSON, the way they are stored. Photos are already references to object
 * storage (`chat-image:<id>`), so this is small.
 */
export function storedParts(message: MyUIMessage): unknown {
	return JSON.parse(JSON.stringify(message.parts));
}

/**
 * Identifies a message with its content. The keys are sorted, because Postgres reorders them, so a
 * message that comes back from the server is still the same version.
 */
export function messageVersion(message: MyUIMessage): string {
	return JSON.stringify([message.id, message.parts], (_key, value: unknown) =>
		value !== null && typeof value === 'object' && !Array.isArray(value)
			? Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : 1)))
			: value
	);
}
