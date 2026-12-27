import { describe, expect, it } from 'vitest';
import {
	changesToWrite,
	settle,
	settleUpdates
} from '#lib/features/assistant/tools/_common/settle.js';

const eggs = { id: 'eggs', name: 'Eggs' };
const toast = { id: 'toast', name: 'Toast' };

describe('settle', () => {
	it('keeps what was written, in the order the card showed it', () => {
		expect(settle([eggs, toast], [{ id: 'toast' }, { id: 'eggs' }], [])).toEqual({
			done: [eggs, toast],
			notFound: []
		});
	});

	it('reports what went missing while the card was open after what was never there', () => {
		expect(settle([eggs, toast], [{ id: 'eggs' }], ['gone'])).toEqual({
			done: [eggs],
			notFound: ['gone', 'toast']
		});
	});
});

describe('planned updates', () => {
	const changed = { id: 'changed', changes: { calories: 350 } };
	const same = { id: 'same', changes: {} };
	const gone = { id: 'gone', changes: { calories: 100 } };
	const updates = [changed, same, gone];

	it('writes only the entries that change', () => {
		expect(changesToWrite(updates)).toEqual([
			{ id: 'changed', data: { calories: 350 } },
			{ id: 'gone', data: { calories: 100 } }
		]);
	});

	it('counts an entry left as it was as updated, and one deleted meanwhile as not found', () => {
		expect(settleUpdates({ updates, notFound: ['never'] }, [{ id: 'changed' }])).toEqual({
			done: [changed, same],
			notFound: ['never', 'gone']
		});
	});
});
