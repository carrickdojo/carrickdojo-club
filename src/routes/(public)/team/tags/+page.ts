// Gives the tags page every tag with a count of the docs that use it
import { sectionPages } from '#lib/content.ts';
import { tags } from '../../../../content/team/tags';
import type { PageLoad } from './$types';

export const prerender = true;

export const load: PageLoad = () => ({
	tags: tags.map((tag) => ({
		...tag,
		count: sectionPages('team').filter((doc) => doc.tags?.includes(tag.slug)).length
	}))
});
