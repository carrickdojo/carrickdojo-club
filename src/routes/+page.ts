import { collectionBodies } from '#lib/collections.ts';
import { collectionPages } from '#lib/content.ts';
import type { PageLoad } from './$types';

// The front page is built from the Markdown files in src/content/home, in order
export const load: PageLoad = async () => {
	const blocks = await Promise.all(
		collectionPages('home').map(async (block) => {
			const body = await collectionBodies[`/src/content/${block.slug}.md`]();
			return { block, content: body.default };
		})
	);
	return { blocks };
};
