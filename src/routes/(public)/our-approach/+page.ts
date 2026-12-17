// Loads "How we handle data", but only if it is visible (published, or in dev).
import { error } from '@sveltejs/kit';
import { imageFor, isVisible, pageBySlug } from '#lib/content.ts';
import Content from '../../../content/home/our-approach-to-data.md';
import type { PageLoad } from './$types';

// /our-approach shows src/content/home/our-approach-to-data.md. Until it is published, there is no page.
export const load: PageLoad = () => {
	const page = pageBySlug('home/our-approach-to-data');
	if (!page || !isVisible(page)) error(404, 'Not found');
	return { page, image: imageFor(page), content: Content };
};
