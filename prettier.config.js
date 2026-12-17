// Prettier sets how our files are laid out, so nobody has to argue about it. `pnpm run format`
// rewrites files to match and `pnpm run lint` checks them. The plugins teach it about Svelte,
// Markdown with mdsvex, and the order of Tailwind classes.
/** @type {import("prettier").Config} */
const config = {
	useTabs: true,
	singleQuote: true,
	trailingComma: 'none',
	printWidth: 100,
	plugins: ['prettier-plugin-svelte', '@mdsvex/prettier-plugin', 'prettier-plugin-tailwindcss'],
	overrides: [{ files: '*.svelte', options: { parser: 'svelte' } }],
	tailwindStylesheet: './src/routes/layout.css'
};

export default config;
