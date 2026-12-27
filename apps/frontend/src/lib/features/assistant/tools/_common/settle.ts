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

type Update = WithId & { changes: object };

const changesSomething = ({ changes }: Update) => Object.keys(changes).length > 0;

/** The planned updates in the form the mutations write, without those that change nothing. */
export const changesToWrite = <T extends Update>(updates: T[]) =>
	updates
		.filter(changesSomething)
		.map(({ id, changes }): { id: string; data: T['changes'] } => ({ id, data: changes }));

/**
 * `settle` for planned updates. Entries the edit leaves as they were count as updated: they are what
 * the user wanted.
 */
export const settleUpdates = <T extends Update>(
	planned: { updates: T[]; notFound: string[] },
	written: WithId[]
) =>
	settle(
		planned.updates,
		[...written, ...planned.updates.filter((update) => !changesSomething(update))],
		planned.notFound
	);
