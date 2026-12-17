// Loads the Privacy page, but only if it is visible (published, or in dev).
import { error } from '@sveltejs/kit';
import { imageFor, isVisible, pageBySlug } from '#lib/content.ts';
import Content from '../../../content/privacy/site-privacy.md';
import type { PageLoad } from './$types';

// /privacy shows src/content/privacy/site-privacy.md. Until it is published, there is no page.
export const load: PageLoad = () => {
	const page = pageBySlug('privacy/site-privacy');
	if (!page || !isVisible(page)) error(404, 'Not found');
	return { page, image: imageFor(page), content: Content };
};
