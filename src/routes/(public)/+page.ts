// Loads the front page: the welcome text (shown in the About tile, but only if it is visible,
// meaning published, or in dev) and the news.
import { isVisible, pageBySlug } from '#lib/content.ts';
import { latestNews } from '#lib/news.ts';
import Welcome from '../../content/home/welcome-message.md';
import type { PageLoad } from './$types';

export const load: PageLoad = () => {
	const page = pageBySlug('home/welcome-message');
	return { welcome: page && isVisible(page) ? page : null, content: Welcome, news: latestNews };
};
