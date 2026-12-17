// Loads the charter page, but only if it is visible (published, or in dev).
import { error } from '@sveltejs/kit';
import { imageFor, isVisible, pageBySlug } from '#lib/content.ts';
import Charter from '../../../content/charter/club-charter.md';
import type { PageLoad } from './$types';

// /charter shows src/content/charter/club-charter.md. Until it is published, there is no page.
export const load: PageLoad = () => {
	const page = pageBySlug('charter/club-charter');
	if (!page || !isVisible(page)) error(404, 'Not found');
	return { page, image: imageFor(page), content: Charter };
};
