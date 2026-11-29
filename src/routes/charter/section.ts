import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for every page in /charter. There are no pages yet. To add the first one, copy the
// +layout.svelte, +layout.ts and +page.svelte from the safeguarding folder (see the docs page
// "Content pages").
export const section = {
	title: 'Charter',
	description: 'The CoderDojo Charter and how CarrickDojo follows it.',
	approver: 'mentor',
	audience: 'everyone',
	requireReview: true
} satisfies SectionConfig;
