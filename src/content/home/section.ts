import type { SectionConfig } from '#lib/content-schema.ts';

// The sections of the front page, shown in `order`. They have no addresses of their own.
export const section = {
	title: 'Front page',
	description: 'The sections of the front page.',
	approver: 'mentor',
	audience: 'everyone',
	requireReview: true
} satisfies SectionConfig;
