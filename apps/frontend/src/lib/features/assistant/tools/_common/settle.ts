type WithId = { id: string };

/**
 * Sorts what a card asked for by whether it was written. Another write can remove an entry while
 * its card is open, so those join the ids the device never had.
 */
export function settle<T extends WithId>(asked: T[], written: WithId[], notFound: string[]) {
	const ids = new Set(written.map(({ id }) => id));
	return {
		done: asked.filter(({ id }) => ids.has(id)),
		notFound: [...notFound, ...asked.filter(({ id }) => !ids.has(id)).map(({ id }) => id)]
	};
}
