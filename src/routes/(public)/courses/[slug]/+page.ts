// Loads one courses page for the address, such as /courses/ninja-guide. Only published pages are
// built into the live site. An unpublished page shows "not found" there.
import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { imageFor, isVisible, pageBySlug, sectionPages } from '#lib/content.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Only published pages are built. A page that isn't published has no address on the live site.
export const prerender = 'auto';
export const entries: EntryGenerator = () =>
	sectionPages('courses').map((item) => ({ slug: item.name }));

// The text of each page, loaded one at a time
const bodies = import.meta.glob<{ default: Component }>('/src/content/courses/*.md');

export const load: PageLoad = async ({ params }) => {
	const page = pageBySlug(`courses/${params.slug}`);
	const body = bodies[`/src/content/courses/${params.slug}.md`];
	if (!page || !isVisible(page) || !body) error(404, 'Not found');
	return { page, image: imageFor(page), content: (await body()).default };
};
