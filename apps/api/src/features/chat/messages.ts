import type { UIDataTypes, UIMessage } from 'ai';
import type { MyUITools } from './tools/index.js';

export type MyUIMessage = UIMessage<unknown, UIDataTypes, MyUITools>;

/** What the model is told when the user moved on without answering a tool call it made. */
const UNANSWERED: Record<string, unknown> = {
	'tool-requireClarification': 'No answer provided, continue without this information.',
	// Not confirmed: the user sent another message instead.
	'tool-createFoodEntry': { logged: false, meal: null },
	'tool-deleteFoodEntries': { deleted: [], cancelled: true, notFound: [] },
	'tool-updateFoodEntries': { updated: [], cancelled: true, notFound: [] },
	'tool-createActivityEntry': { logged: false },
	'tool-deleteActivityEntries': { deleted: [], cancelled: true, notFound: [] },
	'tool-updateActivityEntries': { updated: [], cancelled: true, notFound: [] }
};

/** Tools the app answers by itself. A call still open was cut short, so it is closed as an error. */
const UNREAD: Record<string, string> = {
	'tool-readFoodEntries': 'The entries could not be read, continue without them.',
	'tool-readActivityEntries': 'The activities could not be read, continue without them.'
};

/**
 * Answers every tool call that is still waiting on the user. A model provider rejects a
 * conversation with a tool call that has no result, which is what a typed message leaves
 * behind when it replaces a pending question or food entry, and what a reload leaves behind
 * when it interrupts a read.
 */
export function resolveMessages(messages: MyUIMessage[]): MyUIMessage[] {
	return messages.map((message) => {
		if (message.role !== 'assistant') return message;

		return {
			...message,
			parts: message.parts.map((part) => {
				if (!('state' in part) || part.state !== 'input-available') return part;
				if (part.type in UNANSWERED) {
					return {
						...part,
						state: 'output-available' as const,
						output: UNANSWERED[part.type]
					} as MyUIMessage['parts'][number];
				}
				if (part.type in UNREAD) {
					return {
						...part,
						state: 'output-error' as const,
						errorText: UNREAD[part.type]
					} as MyUIMessage['parts'][number];
				}
				return part;
			})
		} as MyUIMessage;
	});
}
