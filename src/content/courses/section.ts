import type { SectionConfig } from '#lib/content-schema.ts';

// The defaults for every page in /courses. A page can override any of them in its front matter.
export const section = {
	title: 'Courses',
	description: 'Courses run at CarrickDojo, with a guide for ninjas and a guide for mentors.',
	// Only a mentor's review makes a course page "reviewed"
	approver: 'mentor',
	// Each page says who it is for (ninja or mentor) in its own front matter
	audience: 'everyone',
	// A course page can't be published until it has been reviewed
	requireReview: true
} satisfies SectionConfig;
