import { describe, expect, it } from 'vitest';
import { settle } from '#lib/features/assistant/tools/_common/settle.js';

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
