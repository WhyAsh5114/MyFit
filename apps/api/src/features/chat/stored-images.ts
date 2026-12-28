import { getStorage } from '#lib/storage.js';

/** Where a user's photos live in the bucket. */
const userFolder = (userId: string) => `chat-images/${userId}/`;

/** Where one photo lives. The user id comes from the session, never the client. */
export const imageKey = (userId: string, id: string) => `${userFolder(userId)}${id}`;

/** Deletes every photo a user sent in chat. Throws when the store fails, so the caller can stop. */
export async function deleteUserImages(userId: string) {
	const storage = await getStorage();
	if (!storage) return;

	// A page holds up to 1,000 keys. Deleting them moves the next ones onto the first page.
	for (;;) {
		const { contents = [] } = await storage.list({ prefix: userFolder(userId) });
		if (contents.length === 0) return;
		await Promise.all(contents.map(({ key }) => storage.delete(key)));
	}
}
