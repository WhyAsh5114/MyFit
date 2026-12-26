import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';

type Options<Variables, Data> = {
	mutationFn: (variables: Variables) => Promise<Data>;
	/** Awaited before the mutation settles, so a returned reload finishes before the caller continues. */
	onSuccess?: (data: Data, variables: Variables) => unknown;
};

/**
 * A write with the state a button needs: `isPending` while any call is in flight. A failure shows an
 * error toast and is logged here, so no caller reports it again. `mutateAsync` then rejects, so
 * callers can stay on their form; `mutate` doesn't. A call is never retried.
 */
export function useMutation<Variables, Data>(options: Options<Variables, Data>) {
	let pending = $state(0);

	async function mutateAsync(variables: Variables): Promise<Data> {
		pending++;
		try {
			const data = await options.mutationFn(variables);
			await options.onSuccess?.(data, variables);
			return data;
		} catch (error) {
			toast.error(m['unknownErrorOccurred']());
			console.error('A write failed:', error);
			throw error;
		} finally {
			pending--;
		}
	}

	return {
		get isPending() {
			return pending > 0;
		},
		mutateAsync,
		mutate: (variables: Variables) => void mutateAsync(variables).catch(() => {})
	};
}
