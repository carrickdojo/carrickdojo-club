import type { SectionConfig } from '#lib/content-schema.ts';

// The front page. Its one page, welcome-message.md, is shown at /. It is a message from the
// mentors, so it is published without a review in reviews.md.
export const section = {
	title: 'Front page',
	description: 'The welcome message on the front page.',
	approver: 'mentor',
	audience: 'everyone',
	requireReview: false
} satisfies SectionConfig;
