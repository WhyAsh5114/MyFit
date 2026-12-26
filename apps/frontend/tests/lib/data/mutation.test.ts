import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'svelte-sonner';
import { useMutation } from '#lib/data/mutation.svelte.js';
import { m } from '#lib/paraglide/messages.js';

vi.mock('svelte-sonner', () => ({ toast: { error: vi.fn() } }));

const failure = new Error('The write failed');
const failing = () => useMutation({ mutationFn: () => Promise.reject(failure) });

describe('useMutation', () => {
	let log: ReturnType<typeof vi.spyOn>;
	beforeEach(() => {
		vi.mocked(toast.error).mockClear();
		log = vi
			.spyOn(console, 'error')
			.mockReset()
			.mockImplementation(() => {});
	});

	it('tells the user about a failed write once, logs it and rejects', async () => {
		const save = failing();

		await expect(save.mutateAsync(undefined)).rejects.toBe(failure);

		expect(toast.error).toHaveBeenCalledExactlyOnceWith(m['unknownErrorOccurred']());
		expect(log).toHaveBeenCalledExactlyOnceWith(expect.any(String), failure);
		expect(save.isPending).toBe(false);
	});

	it('reports a failure from mutate, which does not reject', async () => {
		failing().mutate(undefined);

		await vi.waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
	});

	it('says nothing when a write succeeds', async () => {
		const onSuccess = vi.fn();
		const save = useMutation({ mutationFn: async (id: string) => id.length, onSuccess });

		await expect(save.mutateAsync('abc')).resolves.toBe(3);

		expect(onSuccess).toHaveBeenCalledExactlyOnceWith(3, 'abc');
		expect(toast.error).not.toHaveBeenCalled();
	});
});
