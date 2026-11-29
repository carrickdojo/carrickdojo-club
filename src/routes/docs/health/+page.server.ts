import { collectionPages, docs } from '#lib/content.ts';
import { collections } from '../../../content/collections';
import type { PageServerLoad } from './$types';

// Built once into plain HTML, like the other docs pages
export const prerender = true;

// The page text, read here so it never reaches the browser
const text = import.meta.glob<string>('/src/content/docs/**/*.md', {
	eager: true,
	query: '?raw',
	import: 'default'
});

const day = (date: string) =>
	new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	});

// Which pages link to which: `related` lists, plus links like (/docs/how-to/add-a-poll) in the text
const linked = new Set<string>();
for (const doc of docs) {
	const body = text[`/src/content/docs/${doc.slug}.md`] ?? '';
	const found = [...body.matchAll(/\]\(\/docs\/([a-z0-9/-]+)(?:#[^)]*)?\)/g)].map((m) => m[1]);
	for (const slug of [...found, ...doc.related]) {
		if (slug !== doc.slug) linked.add(slug);
	}
}

export const load: PageServerLoad = () => {
	// The pages of every collection are checked too, but only the docs can be orphaned
	const everything = [
		...docs,
		...collections.filter((c) => c.kind === 'pages').flatMap((c) => collectionPages(c.slug))
	];

	// For a collection's page, `collection` and `name` give its address
	const item = (page: { slug: string; title: string; section: string }, detail: string) => {
		const collection = collections.find((c) => c.slug === page.section);
		return {
			slug: page.slug,
			title: page.title,
			detail,
			collection: collection?.slug,
			name: collection ? page.slug.slice(collection.slug.length + 1) : undefined
		};
	};

	const groups = [
		{
			key: 'overdue',
			icon: '🥀',
			title: 'Overdue for review',
			blurb: 'A mentor reviewed these, but the review has run out.',
			items: everything
				.filter((doc) => doc.overdue && doc.dueOn)
				.map((doc) => item(doc, `was due ${day(doc.dueOn ?? '')}`))
		},
		{
			key: 'drifted',
			icon: '🧭',
			title: 'Drifted',
			blurb: 'The tool has moved on since the page was written.',
			items: everything
				.filter((doc) => doc.versionDrift)
				.map((doc) =>
					item(
						doc,
						`${doc.versionDrift?.name} ${doc.versionDrift?.wrote}, now ${doc.versionDrift?.now}`
					)
				)
		},
		{
			key: 'unreviewed',
			icon: '👀',
			title: 'Not reviewed yet',
			blurb: 'No mentor has checked these.',
			items: everything
				.filter((doc) => doc.status === 'draft' || doc.status === 'needs-review')
				.map((doc) => item(doc, doc.status))
		},
		{
			key: 'orphaned',
			icon: '🏝️',
			title: 'Orphaned',
			blurb: 'No other page links to these, so readers only find them in the sidebar.',
			items: docs
				.filter((doc) => !linked.has(doc.slug))
				.map((doc) => item(doc, 'nothing links here'))
		}
	];

	return { groups, total: everything.length };
};
