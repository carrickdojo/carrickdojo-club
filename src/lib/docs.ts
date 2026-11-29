import { sections } from '../content/docs/sections';
import { tags } from '../content/docs/tags';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
// How quickly a page goes out of date: CSS basics hardly ever, SvelteKit often
const VOLATILITIES = ['low', 'medium', 'high'] as const;
// Only a person can make a page 'reviewed'
const STATUSES = ['draft', 'needs-review', 'reviewed'] as const;
const KEYS = [
	'title',
	'description',
	'order',
	'level',
	'volatility',
	'status',
	'tags',
	'icon',
	'tracks'
];

export interface DocMeta {
	title: string;
	description?: string;
	order?: number;
	level?: (typeof LEVELS)[number];
	volatility?: (typeof VOLATILITIES)[number];
	status?: (typeof STATUSES)[number];
	tags?: string[];
	icon?: string;
	// The package this page describes, e.g. 'sveltekit'. Used to flag the page when it changes.
	tracks?: string;
}

function fail(slug: string, message: string): never {
	throw new Error(`Doc "${slug}": ${message}`);
}

function text(slug: string, name: string, value: unknown): string | undefined {
	if (value === undefined) return undefined;
	if (typeof value !== 'string' || value === '') fail(slug, `${name} must be some text`);
	return value;
}

function oneOf<T extends string>(
	slug: string,
	name: string,
	value: unknown,
	allowed: readonly T[]
): T | undefined {
	if (value === undefined) return undefined;
	const match = allowed.find((item) => item === value);
	if (match === undefined) fail(slug, `${name} must be one of: ${allowed.join(', ')}`);
	return match;
}

/**
 * Checks a page's front matter. A mistake stops the build, rather than breaking the live site.
 */
function parseDoc(slug: string, meta: unknown): DocMeta {
	if (typeof meta !== 'object' || meta === null || Array.isArray(meta)) {
		fail(slug, 'missing front matter');
	}
	const record = meta as Record<string, unknown>;

	const unknownKey = Object.keys(record).find((key) => !KEYS.includes(key));
	if (unknownKey) fail(slug, `unknown front matter "${unknownKey}" (a typo?)`);

	const title = text(slug, 'title', record.title);
	if (!title) fail(slug, 'needs a title');

	if (record.order !== undefined && typeof record.order !== 'number') {
		fail(slug, 'order must be a number');
	}

	let pageTags: string[] | undefined;
	if (record.tags !== undefined) {
		const known = tags.map((tag) => tag.slug);
		const list = record.tags;
		if (!Array.isArray(list)) fail(slug, 'tags must be a list');
		pageTags = list.map((tag: unknown) => {
			if (typeof tag !== 'string' || !known.some((slugName) => slugName === tag)) {
				fail(slug, `unknown tag "${String(tag)}" (add it to tags.ts, or fix the spelling)`);
			}
			return tag;
		});
		if (new Set(pageTags).size !== pageTags.length) fail(slug, 'a tag is listed twice');
	}

	return {
		title,
		description: text(slug, 'description', record.description),
		order: record.order,
		level: oneOf(slug, 'level', record.level, LEVELS),
		volatility: oneOf(slug, 'volatility', record.volatility, VOLATILITIES),
		status: oneOf(slug, 'status', record.status, STATUSES),
		tags: pageTags,
		icon: text(slug, 'icon', record.icon),
		tracks: text(slug, 'tracks', record.tracks)
	};
}

// Front matter only. The page content is loaded separately, one page at a time.
const metadata = import.meta.glob<unknown>('/src/content/docs/**/*.md', {
	eager: true,
	query: '?metadata',
	import: 'metadata'
});

// e.g. '/src/content/docs/reference/changelog.md' becomes slug 'reference/changelog'
export const docs = Object.entries(metadata)
	.map(([path, meta]) => {
		const slug = path.replace('/src/content/docs/', '').replace(/\.md$/, '');
		const section = slug.split('/')[0];
		if (!sections.some((s) => s.slug === section)) {
			fail(slug, `the folder "${section}" is not listed in sections.ts`);
		}
		return { ...parseDoc(slug, meta), slug, section };
	})
	.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

// Sections in the order set in sections.ts, skipping any with no pages yet
export const docsNav = sections
	.map((section) => ({ ...section, pages: docs.filter((doc) => doc.section === section.slug) }))
	.filter((section) => section.pages.length > 0);
