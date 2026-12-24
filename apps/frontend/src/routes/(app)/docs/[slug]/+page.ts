import { error } from '@sveltejs/kit';
import { DOC_SLUGS, docPage, isDocSlug } from '../docs.js';

export const entries = () => DOC_SLUGS.map((slug) => ({ slug }));

export function load({ params }) {
	if (!isDocSlug(params.slug)) error(404);
	return docPage(params.slug);
}
