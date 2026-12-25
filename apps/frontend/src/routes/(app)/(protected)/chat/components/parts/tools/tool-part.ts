import type { MyUITools } from '@myfit/api';
import type { ToolUIPart, UIToolInvocation } from 'ai';

/** The message part that holds a call to tool `K` and its state, or to any tool. */
export type ToolPart<K extends keyof MyUITools = keyof MyUITools> = ToolUIPart<Pick<MyUITools, K>>;

/** The tools that change saved data once the user confirms, whose answer says if they cancelled. */
export type ConfirmedTool = {
	[K in keyof MyUITools]: MyUITools[K]['output'] extends { cancelled: boolean } ? K : never;
}[keyof MyUITools];

/**
 * `ToolPart` for a component shared by those tools. TypeScript works out `K` from `type`, which it
 * can't do through `ToolPart`.
 */
export type ConfirmedToolPart<K extends ConfirmedTool> = {
	type: `tool-${K}`;
} & UIToolInvocation<{ input: MyUITools[K]['input']; output: MyUITools[K]['output'] }>;
