import { docs } from '#lib/content.ts';
import { tags } from '../tags';
import type { PageLoad } from './$types';

export const prerender = true;

export const load: PageLoad = () => ({
	tags: tags.map((tag) => ({
		...tag,
		count: docs.filter((doc) => doc.tags?.includes(tag.slug)).length
	}))
});
