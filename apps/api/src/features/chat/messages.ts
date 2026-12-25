import { isToolUIPart, type UIDataTypes, type UIMessage } from 'ai';
import type { MyUITools } from './tools/index.js';

export type MyUIMessage = UIMessage<unknown, UIDataTypes, MyUITools>;

/** Tells the model what became of a call nobody answered, without inviting it to call again. */
const NOT_COMPLETED =
	'Not completed: the user moved on without confirming, or the app closed first. Nothing was changed. Do not repeat this call unless the user still wants it.';

/**
 * Closes every tool call that is still open, which is what a typed message leaves behind when it
 * replaces a pending card, and what a reload leaves behind when it interrupts a read. An open call
 * is dropped before the messages reach the model, which would then not know it had made it.
 */
export function resolveMessages(messages: MyUIMessage[]): MyUIMessage[] {
	return messages.map((message) => ({
		...message,
		parts: message.parts.map((part) =>
			isToolUIPart(part) && part.state === 'input-available'
				? { ...part, state: 'output-error', errorText: NOT_COMPLETED }
				: part
		)
	}));
}
