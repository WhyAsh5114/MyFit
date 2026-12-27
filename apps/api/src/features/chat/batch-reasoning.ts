import type { InferUIMessageChunk } from 'ai';
import type { MyUIMessage } from './messages.js';

type Chunk = InferUIMessageChunk<MyUIMessage>;
type ReasoningDelta = Extract<Chunk, { type: 'reasoning-delta' }>;

/**
 * Sends the model's reasoning about twice a second instead of once per token. The app never shows it,
 * but each piece still costs a phone an update of the whole message. It has to reach the app, because
 * the app sends it back with the next request and some models reject a tool call without it.
 */
export function batchReasoning(intervalMs = 500): TransformStream<Chunk, Chunk> {
	let waiting: ReasoningDelta | null = null;
	let sentAt = 0;

	const send = (controller: TransformStreamDefaultController<Chunk>) => {
		if (!waiting) return;
		controller.enqueue(waiting);
		waiting = null;
		sentAt = Date.now();
	};

	return new TransformStream({
		transform(chunk, controller) {
			if (chunk.type !== 'reasoning-delta') {
				send(controller);
				controller.enqueue(chunk);
				return;
			}
			if (waiting && waiting.id !== chunk.id) send(controller);
			waiting = { ...waiting, ...chunk, delta: (waiting?.delta ?? '') + chunk.delta };
			if (Date.now() - sentAt >= intervalMs) send(controller);
		},
		flush: send
	});
}
