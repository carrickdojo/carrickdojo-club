// The Images gallery: every picture in the library, for every signed-in member. It searches by
// words, group and tag, and shows one page of small thumbnails at a time so it loads fast.
import { error } from '@sveltejs/kit';
import { listCategories, popularTags, searchImages } from '#lib/server/library.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) error(404, 'Not found');
	const search = {
		q: (url.searchParams.get('q') ?? '').slice(0, 60).trim(),
		category: (url.searchParams.get('category') ?? '').slice(0, 24),
		tag: (url.searchParams.get('tag') ?? '').slice(0, 20),
		page: Number(url.searchParams.get('page')) || 1
	};
	const [result, categories, tags] = await Promise.all([
		searchImages(search),
		listCategories(),
		popularTags(30)
	]);
	return { search, ...result, categories, tags };
};
