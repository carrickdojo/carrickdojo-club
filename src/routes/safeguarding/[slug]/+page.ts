import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { safeguarding } from '#lib/docs.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Built once into plain HTML, like the docs
export const prerender = 'auto';
export const entries: EntryGenerator = () =>
	safeguarding.map((page) => ({ slug: page.slug.replace('safeguarding/', '') }));

const pages = import.meta.glob<{ default: Component }>('/src/content/safeguarding/**/*.md');

export const load: PageLoad = async ({ params }) => {
	const page = safeguarding.find((item) => item.slug === `safeguarding/${params.slug}`);
	if (!page) error(404, 'Page not found');

	const content = await pages[`/src/content/safeguarding/${params.slug}.md`]();
	return { page, content: content.default };
};
