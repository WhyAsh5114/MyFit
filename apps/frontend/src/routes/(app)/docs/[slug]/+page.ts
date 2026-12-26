import { error } from '@sveltejs/kit';
import { DOC_SLUGS, docPage, isDocSlug } from '../docs.js';
import type { PageLoad } from './$types';

export const entries = () => DOC_SLUGS.map((slug) => ({ slug }));

export const load: PageLoad = ({ params }) => {
	if (!isDocSlug(params.slug)) error(404);
	return docPage(params.slug);
};
