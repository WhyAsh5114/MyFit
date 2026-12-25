import type { MyUITools } from '@myfit/api';
import type { ToolUIPart } from 'ai';

/** The message part that holds a call to tool `K` and its state, or to any tool. */
export type ToolPart<K extends keyof MyUITools = keyof MyUITools> = ToolUIPart<Pick<MyUITools, K>>;
