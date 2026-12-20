// Finds one tag from the address and the docs pages that have it. An unknown tag shows "not
// found".
import { error } from '@sveltejs/kit';
import { sectionPages } from '#lib/content.ts';
import { tags } from '../../../../../content/team/tags';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;
export const entries: EntryGenerator = () => tags.map((tag) => ({ tag: tag.slug }));

export const load: PageLoad = ({ params }) => {
	const tag = tags.find((item) => item.slug === params.tag);
	if (!tag) error(404, 'Tag not found');

	return { tag, pages: sectionPages('team').filter((doc) => doc.tags?.includes(tag.slug)) };
};
