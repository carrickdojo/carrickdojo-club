import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for every page in /safeguarding. A page can override any of them in its front matter.
export const section = {
	title: 'Safeguarding',
	description: 'How CarrickDojo keeps children safe.',
	// Only the Safeguarding Officer's review makes a safeguarding page "reviewed"
	approver: 'safeguarding-officer',
	audience: 'everyone',
	// A safeguarding page can't be published until it has been reviewed
	requireReview: true
} satisfies SectionConfig;
