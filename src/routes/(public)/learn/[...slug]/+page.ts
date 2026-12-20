// Loads /learn (the landing page) or one Learn page, such as /learn/guides/try-linux. Only
// published pages are built into the live site. An unpublished page shows "not found" there.
import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { imageFor, isVisible, pageByName, sectionPages } from '#lib/content.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;
export const entries: EntryGenerator = () => [
	{ slug: '' },
	...sectionPages('learn').map((item) => ({ slug: item.name }))
];

// The text of each page, loaded one at a time
const bodies = import.meta.glob<{ default: Component }>('/src/content/learn/*/*.md');

export const load: PageLoad = async ({ params }) => {
	// /learn itself has no page of its own: it is the landing page
	if (params.slug === '') return { page: null };

	const page = pageByName('learn', params.slug);
	const body = bodies[`/src/content/learn/${params.slug}.md`];
	if (!page || !isVisible(page) || !body) error(404, 'Not found');
	return { page, image: imageFor(page), content: (await body()).default };
};
