import type { AppTool, MyUITools } from '@myfit/api';

/**
 * How the app answers a tool call by itself. `null` leaves the answer to the user, on the tool's
 * card. What it throws is told to the model.
 */
export type AnswerTool<K extends AppTool> = (
	userId: string,
	input: MyUITools[K]['input']
) => Promise<MyUITools[K]['output'] | null>;
