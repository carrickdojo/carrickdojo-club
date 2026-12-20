// Builds the "Docs health" report: which pages are overdue, drifted, unreviewed, unpublished or
// orphaned. It runs on the server so the page text is read here and never sent to the browser.
import { allPages, isVisible, sectionPages } from '#lib/content.ts';
import type { PageServerLoad } from './$types';

// Built once into plain HTML, like the other docs pages
export const prerender = true;

// The page text, read here so it never reaches the browser
const text = import.meta.glob<string>('/src/content/team/**/*.md', {
	eager: true,
	query: '?raw',
	import: 'default'
});

// A date such as '2026-11-29' written as '29 Nov 2026'
const day = (date: string) =>
	new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	});

// Which pages link to which: `related` lists, plus links like (/team/how-it-works/typing) in the text
const linked = new Set<string>();
const docs = sectionPages('team');
for (const doc of docs) {
	const body = text[`/src/content/team/${doc.name}.md`] ?? '';
	const found = [...body.matchAll(/\]\(\/team\/([a-z0-9/-]+)(?:#[^)]*)?\)/g)].map(
		(m) => `team/${m[1]}`
	);
	for (const slug of [...found, ...doc.related]) {
		if (slug !== doc.slug) linked.add(slug);
	}
}

// Sorts every page into the groups shown on the health page
export const load: PageServerLoad = () => {
	// The pages of every area are checked too, but only the docs can be orphaned.
	// Pages that aren't published are only listed when you run `pnpm run dev`.
	const everything = allPages.filter(isVisible);

	const item = (
		page: { slug: string; name: string; area: string; title: string },
		detail: string
	) => ({
		slug: page.slug,
		title: page.title,
		name: page.name,
		area: page.area,
		detail
	});

	const groups = [
		{
			key: 'overdue',
			icon: '🥀',
			title: 'Overdue for review',
			blurb: 'The approver reviewed these, but the review has run out.',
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
			blurb: 'The approver has not checked these.',
			items: everything
				.filter((doc) => doc.status === 'needs-review')
				.map((doc) => item(doc, `waiting for a ${doc.approver.replace('-', ' ')}`))
		},
		{
			key: 'unpublished',
			icon: '🚧',
			title: 'Not published',
			blurb: 'Only shown when you run pnpm run dev. Readers of the live site cannot see these.',
			items: everything.filter((doc) => !doc.published).map((doc) => item(doc, doc.status))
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
