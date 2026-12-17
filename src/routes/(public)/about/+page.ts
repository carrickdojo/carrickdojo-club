// Loads the About page, but only if it is visible (published, or in dev).
import { error } from '@sveltejs/kit';
import { imageFor, isVisible, pageBySlug } from '#lib/content.ts';
import Content from '../../../content/about/about-the-club.md';
import type { PageLoad } from './$types';

// /about shows src/content/about/about-the-club.md. Until it is published, there is no page.
export const load: PageLoad = () => {
	const page = pageBySlug('about/about-the-club');
	if (!page || !isVisible(page)) error(404, 'Not found');
	return { page, image: imageFor(page), content: Content };
};
