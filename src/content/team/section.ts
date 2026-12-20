import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for every docs page. A page can override any of them in its front matter.
export const section = {
	title: 'Team docs',
	description: 'How the CarrickDojo club site works, for the mentors and the web team.',
	approver: 'mentor',
	audience: 'mentor',
	requireReview: false
} satisfies SectionConfig;
