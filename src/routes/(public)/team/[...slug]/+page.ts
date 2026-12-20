// Loads one docs page for the address, such as /team/how-it-works/typing. Only published pages are
// built into the live site. An unpublished page shows "not found" there.
import { error, redirect } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { imageFor, isVisible, pageByName, sectionPages } from '#lib/content.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Only published docs are built. One that isn't published has no address on the live site.
export const prerender = true;
export const entries: EntryGenerator = () => [
	{ slug: '' },
	...sectionPages('team').map((doc) => ({ slug: doc.name }))
];

// The text of each doc, loaded one at a time
const bodies = import.meta.glob<{ default: Component }>('/src/content/team/*/*.md');

export const load: PageLoad = async ({ params }) => {
	// There is no page at /team itself: send readers to the welcome page
	if (params.slug === '') redirect(307, '/team/start-here/welcome');

	const page = pageByName('team', params.slug);
	const body = bodies[`/src/content/team/${params.slug}.md`];
	if (!page || !isVisible(page) || !body) error(404, 'Not found');
	return { page, image: imageFor(page), content: (await body()).default };
};
