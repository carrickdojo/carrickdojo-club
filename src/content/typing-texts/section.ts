import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for the typing texts: the poems, quotes and code that the typing tool types out.
// There is no page for them on the site (nothing in src/routes shows this folder). The folder is
// here so the review system can look after them, like any other content.
//
// Each file is named <language>-<kind>-<name>.md, such as en-poem-yeats-the-wild-swans-at-coole.md.
// A text in a human language (a poem or a quote) is approved by a translator for that language,
// which is why it needs `language`. Code is approved by a mentor (set `approver: mentor`).
export const section = {
	title: 'Typing texts',
	description: 'Poems, quotes and code that the typing tool types out, in each language.',
	approver: 'translator',
	audience: 'ninja',
	requireReview: true
} satisfies SectionConfig;
