import type { Component } from 'svelte';
import { sectionPages } from '#lib/content.ts';
import type { PageLoad } from './$types';

// The text of each front page block, loaded one at a time
const bodies = import.meta.glob<{ default: Component }>('/src/content/home/**/*.md');

// The front page is built from the Markdown files in src/content/home, in order
export const load: PageLoad = async () => {
	const blocks = await Promise.all(
		sectionPages('home').map(async (block) => {
			const body = await bodies[`/${block.file}`]();
			return { block, content: body.default };
		})
	);
	return { blocks };
};
