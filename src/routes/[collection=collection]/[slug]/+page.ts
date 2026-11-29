import { error } from '@sveltejs/kit';
import { collectionBodies } from '#lib/collections.ts';
import { collectionPages } from '#lib/content.ts';
import { collections } from '../../../content/collections';
import type { EntryGenerator, PageLoad } from './$types';

// Pages found are built into plain HTML. 'auto' means no error if a collection has none yet.
export const prerender = 'auto';
export const entries: EntryGenerator = () =>
	collections
		.filter((item) => item.kind === 'pages')
		.flatMap((item) =>
			collectionPages(item.slug)
				.filter((entry) => entry.slug !== `${item.slug}/index`)
				.map((entry) => ({ collection: item.slug, slug: entry.slug.slice(item.slug.length + 1) }))
		);

export const load: PageLoad = async ({ params }) => {
	const config = collections.find((item) => item.slug === params.collection);
	const slug = `${params.collection}/${params.slug}`;
	const page = collectionPages(params.collection).find((item) => item.slug === slug);
	// index is the landing page, so it has no address of its own
	if (!config || !page || params.slug === 'index') error(404, 'Page not found');

	const content = await collectionBodies[`/src/content/${slug}.md`]();
	return { config, page, content: content.default };
};
