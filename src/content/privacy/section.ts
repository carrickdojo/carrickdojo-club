import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for the site privacy page, site-privacy.md, shown at /privacy.
export const section = {
	title: 'Privacy',
	description: 'What this site keeps about you, in plain words.',
	// Only the Safeguarding Officer's review makes the privacy page "reviewed"
	approver: 'safeguarding-officer',
	audience: 'everyone',
	requireReview: true
} satisfies SectionConfig;
