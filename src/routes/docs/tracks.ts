// The tools a docs page can be written against (the tracks and appliesTo front matter).
// The package is its name in node_modules, as listed on the Site information page.
export const tracks = [
	{ slug: 'sveltekit', title: 'SvelteKit', package: '@sveltejs/kit' },
	{ slug: 'svelte', title: 'Svelte', package: 'svelte' },
	{ slug: 'tailwind', title: 'Tailwind CSS', package: 'tailwindcss' },
	{ slug: 'typescript', title: 'TypeScript', package: 'typescript' },
	{ slug: 'vite', title: 'Vite', package: 'vite' },
	{ slug: 'mdsvex', title: 'mdsvex', package: 'mdsvex' }
] as const;
