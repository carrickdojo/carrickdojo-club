import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for the charter page, club-charter.md, shown at /charter.
export const section = {
	title: 'Charter',
	description: 'The CoderDojo Charter and how CarrickDojo follows it.',
	approver: 'mentor',
	audience: 'everyone',
	requireReview: true
} satisfies SectionConfig;
