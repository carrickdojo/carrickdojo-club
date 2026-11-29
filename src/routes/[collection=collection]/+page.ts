import { error } from '@sveltejs/kit';
import { collectionBodies } from '#lib/collections.ts';
import { collectionPages } from '#lib/content.ts';
import { collections } from '../../content/collections';
import type { EntryGenerator, PageLoad } from './$types';

// A collection with nothing to show yet has no page, so 'auto' never fails the build
export const prerender = 'auto';
export const entries: EntryGenerator = () =>
	collections
		.filter((item) => item.kind === 'pages' && collectionPages(item.slug).length > 0)
		.map((item) => ({ collection: item.slug }));

export const load: PageLoad = async ({ params }) => {
	const config = collections.find((item) => item.slug === params.collection);
	const pages = config ? collectionPages(config.slug) : [];
	if (!config || pages.length === 0) error(404, 'Page not found');

	// index.md, if there is one, is the landing page. The other pages are listed below it.
	const index = pages.find((item) => item.slug === `${config.slug}/index`);
	const body = index ? await collectionBodies[`/src/content/${index.slug}.md`]() : undefined;

	return {
		config,
		index,
		content: body?.default,
		pages: pages.filter((item) => item !== index)
	};
};
