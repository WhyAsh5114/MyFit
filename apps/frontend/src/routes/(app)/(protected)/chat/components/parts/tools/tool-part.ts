import type { MyUITools } from '@myfit/api';
import type { ToolUIPart, UIToolInvocation } from 'ai';

/** The message part that holds a call to tool `K` and its state, or to any tool. */
export type ToolPart<K extends keyof MyUITools = keyof MyUITools> = ToolUIPart<Pick<MyUITools, K>>;

/** The tools that change saved data once the user confirms, whose answer says if they cancelled. */
export type ConfirmedTool = {
	[K in keyof MyUITools]: MyUITools[K]['output'] extends { cancelled: boolean } ? K : never;
}[keyof MyUITools];

/** The tools that create something once the user confirms. */
export type CreateTool = Extract<keyof MyUITools, `create${string}`>;

/** Where a proposal stands. `skipped` means the user typed something else instead of choosing. */
export type ProposalStatus = 'asking' | 'skipped' | 'cancelled' | 'done';

/**
 * `ToolPart` for a component shared by several tools. TypeScript works out `K` from `type`, which it
 * can't do through `ToolPart`.
 */
export type InferredToolPart<K extends keyof MyUITools> = {
	type: `tool-${K}`;
} & UIToolInvocation<{ input: MyUITools[K]['input']; output: MyUITools[K]['output'] }>;
