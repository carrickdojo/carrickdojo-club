// The snippets and examples the web page tool can insert, read from src/content/snippets.json. The
// browser and the server both use this, so it holds no secrets. To add one, add an entry to that
// file (or make a draft from a page with `pnpm run snippets:import`). The build stops if an entry
// is wrong (see scripts/check-content.mjs).
import data from '../content/snippets.json';

export type Snippet = {
	id: string;
	title: string;
	description: string;
	category: string;
	// An example replaces the whole page; a snippet is added to what is there
	kind: 'snippet' | 'example';
	html?: string;
	css?: string;
	js?: string;
	// Where it came from and under what terms, shown under it in the gallery
	credit?: string;
	// The id of a snippet whose CSS this one needs (such as our colour names). It is added first,
	// unless the CSS box already has it.
	needs?: string;
};

export const SNIPPET_CATEGORIES: { id: string; label: string }[] = data.categories;
export const SNIPPETS = data.snippets as Snippet[];
export const EXAMPLES = SNIPPETS.filter((item) => item.kind === 'example');

export const findSnippet = (id: string): Snippet | undefined =>
	SNIPPETS.find((item) => item.id === id);

export const findExample = (id: string): Snippet | undefined =>
	EXAMPLES.find((item) => item.id === id);
