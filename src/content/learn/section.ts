import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for every page in /learn. A page can override any of them in its front matter.
export const section = {
	title: 'Learn',
	description:
		'Guides and explanations for ninjas and parents: Linux, computers and how they work.',
	// Only a mentor's review makes a learn page "reviewed"
	approver: 'mentor',
	audience: 'everyone',
	// A learn page can't be published until it has been reviewed
	requireReview: true
} satisfies SectionConfig;
