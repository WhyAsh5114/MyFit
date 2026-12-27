import {
	defaults,
	superForm,
	type FormOptions,
	type SuperForm,
	type SuperValidated
} from 'sveltekit-superforms';
import { zod4, zod4Client, type ValidationAdapter } from 'sveltekit-superforms/adapters';
import type { z } from 'zod';

type Options<Data extends Record<string, unknown>> = {
	/** Starting values. A field left out starts at the schema's default. */
	initial?: Partial<NoInfer<Data>>;
	/**
	 * Saves the parsed data. A check the schema can't make goes here too: call superforms' `setError`
	 * with `form`, and return without saving.
	 */
	onValid: (data: Data, form: SuperValidated<Data>) => unknown;
	/** Runs instead of `onValid`. The fields already show their errors. */
	onInvalid?: () => unknown;
	/** Superforms' own event, before validation, for a submit button that doesn't save the form. */
	onSubmit?: FormOptions<Data>['onSubmit'];
};

/**
 * A superform for this app, where every form saves on the device and none has a server action. It
 * keeps what was typed after a save.
 */
export function spaForm<Data extends Record<string, unknown>>(
	schema: z.ZodType<Data>,
	{ initial, onValid, onInvalid, onSubmit }: Options<Data>
): SuperForm<Data> {
	// The adapters' types don't resolve for a generic schema.
	const adapter = zod4(schema) as unknown as ValidationAdapter<Data>;
	const validators = zod4Client(schema) as unknown as ValidationAdapter<Data>;

	return superForm<Data>(defaults(initial as Data, adapter), {
		SPA: true,
		// Without it, superforms refuses a form whose data holds lists of objects.
		dataType: 'json',
		resetForm: false,
		validators,
		onSubmit,
		onUpdate: async ({ form }) => {
			if (form.valid) await onValid(form.data, form);
			else await onInvalid?.();
		}
	});
}
