import type { Component } from 'svelte';

// The Markdown files of every collection listed in src/content/collections.ts.
// Each folder is written out here on purpose, so that nothing else in src/content (such as
// polls) is ever bundled into the site's pages. Add a new collection to both lists.
export const collectionMetadata = import.meta.glob<unknown>(
	[
		'/src/content/safeguarding/**/*.md',
		'/src/content/charter/**/*.md',
		'/src/content/home/**/*.md'
	],
	{ eager: true, query: '?metadata', import: 'metadata' }
);

export const collectionBodies = import.meta.glob<{ default: Component }>([
	'/src/content/safeguarding/**/*.md',
	'/src/content/charter/**/*.md',
	'/src/content/home/**/*.md'
]);
