// Loads the front page's welcome message, but only if it is visible (published, or in dev).
import { imageFor, isVisible, pageBySlug } from '#lib/content.ts';
import Welcome from '../../content/home/welcome-message.md';
import type { PageLoad } from './$types';

// The front page shows src/content/home/welcome-message.md. Until it is published (and in
// `pnpm run build`, its text is left out while it isn't), readers see the placeholder instead.
export const load: PageLoad = () => {
	const page = pageBySlug('home/welcome-message');
	if (!page || !isVisible(page)) return { page: null, image: undefined, content: Welcome };
	return { page, image: imageFor(page), content: Welcome };
};
