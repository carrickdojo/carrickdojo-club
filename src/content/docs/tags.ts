// The tags a docs page may use. Sections are for finding your way round; tags cut across them.
// A page with a tag that isn't listed here stops the build, so there are no typos or near-copies.
export const tags = [
	{ slug: 'polls', title: 'Polls', icon: '🗳️' },
	{ slug: 'sessions', title: 'Sessions', icon: '📅' },
	{ slug: 'sign-in', title: 'Sign-in', icon: '🔑' },
	{ slug: 'privacy', title: 'Privacy', icon: '🔒' },
	{ slug: 'accessibility', title: 'Accessibility', icon: '♿' },
	{ slug: 'content', title: 'Content', icon: '📝' },
	{ slug: 'deploys', title: 'Deploys', icon: '🚀' },
	{ slug: 'setup', title: 'Setup', icon: '🛠️' },
	{ slug: 'testing', title: 'Testing', icon: '🧪' },
	{ slug: 'wordpress', title: 'WordPress', icon: '🔌' },
	{ slug: 'tooling', title: 'Tooling', icon: '🧰' },
	{ slug: 'troubleshooting', title: 'Troubleshooting', icon: '🩹' }
] as const;
