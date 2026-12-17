import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for the About page, about-the-club.md, shown at /about.
export const section = {
	title: 'About',
	description: 'About CarrickDojo and this site.',
	approver: 'mentor',
	audience: 'everyone',
	requireReview: true
} satisfies SectionConfig;
