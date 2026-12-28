const KEY = 'chatNotice';

/**
 * What the user agreed to: the company the chat sends their data to, for this account. Change the
 * first part when the provider changes, so everyone is asked again.
 */
const agreement = (userId: string) => `deepseek:${userId}`;

/** Whether this account agreed, on this device, to what the chat sends to the AI provider. */
export const hasAgreedToChat = (userId: string) => localStorage.getItem(KEY) === agreement(userId);

/** Remembers that the user agreed, so the chat opens without the notice from now on. */
export const agreeToChat = (userId: string) => localStorage.setItem(KEY, agreement(userId));
