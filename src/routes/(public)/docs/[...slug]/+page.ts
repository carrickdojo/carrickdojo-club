// Loads one docs page for the address, such as /docs/how-it-works/typing. Only published pages are
// built into the live site. An unpublished page shows "not found" there.
import { error, redirect } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { docs, imageFor, isVisible, pageBySlug } from '#lib/content.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Only published docs are built. One that isn't published has no address on the live site.
export const prerender = true;
export const entries: EntryGenerator = () => [
	{ slug: '' },
	...docs.map((doc) => ({ slug: doc.slug }))
];

// The text of each doc, loaded one at a time
const bodies = import.meta.glob<{ default: Component }>('/src/content/docs/*/*.md');

export const load: PageLoad = async ({ params }) => {
	// There is no page at /docs itself: send readers to the welcome page
	if (params.slug === '') redirect(307, '/docs/start-here/welcome');

	const page = pageBySlug(params.slug);
	const body = bodies[`/src/content/docs/${params.slug}.md`];
	if (!page || page.area !== 'docs' || !isVisible(page) || !body) error(404, 'Not found');
	return { page, image: imageFor(page), content: (await body()).default };
};
