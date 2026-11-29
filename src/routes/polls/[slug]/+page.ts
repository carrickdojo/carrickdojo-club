// Adds the questionnaire's Markdown text (its intro) to the data the server loaded
import type { Component } from 'svelte';
import type { PageLoad } from './$types';

// Each questionnaire file can be loaded as a page. They load one at a time when asked for.
const pages = import.meta.glob<{ default: Component }>('/src/content/polls/*.md');

export const load: PageLoad = async ({ data }) => {
	const page = await pages[`/src/content/polls/${data.questionnaire.slug}.md`]();
	return { ...data, content: page.default };
};
