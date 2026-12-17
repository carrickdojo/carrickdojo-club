// Vite's settings: how the site is built and which plugins it uses. Vite is the tool that
// bundles our code for the browser. Most of the imports below are mdsvex plugins, which add
// features to the Markdown pages (callouts, tabs, diagrams and so on).
import { link_check } from '@mdsvex/plugin-link-check';
import { page_data } from '@mdsvex/plugin-page-data';
import { numbering } from '@mdsvex/plugin-numbering';
import { citations } from '@mdsvex/plugin-citations';
import { references } from '@mdsvex/plugin-references';
import { external_links } from '@mdsvex/plugin-external-links';
import { toc } from '@mdsvex/plugin-toc';
import { anchors } from '@mdsvex/plugin-anchors';
import { figures } from '@mdsvex/plugin-figures';
import { embeds } from '@mdsvex/plugin-embeds';
import { diagram } from '@mdsvex/plugin-diagram';
import { code_blocks } from '@mdsvex/plugin-code-blocks';
import { emoji } from '@mdsvex/plugin-emoji';
import { tabs } from '@mdsvex/plugin-tabs';
import { steps } from '@mdsvex/plugin-steps';
import { elements } from '@mdsvex/plugin-elements';
import { callouts } from '@mdsvex/plugin-callouts';
import { mdsvex } from 'mdsvex';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';

// Installed version of a package, read from node_modules at build time. We show these on the
// site information page and use them to spot docs written for an older version of a tool.
const installed = (name: string): string =>
	(JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')) as { version: string })
		.version;

// The facts about this build. `define` below makes them available to the site as __BUILD_INFO__.
// On Vercel the commit and branch come from its environment variables; locally they say 'local'.
const buildInfo = {
	built: new Date().toISOString(),
	commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
	// The whole hash, for the link to the commit on GitHub
	commitFull: process.env.VERCEL_GIT_COMMIT_SHA ?? 'local',
	branch: process.env.VERCEL_GIT_COMMIT_REF ?? 'local',
	node: process.version,
	packages: Object.fromEntries(
		['@sveltejs/kit', 'svelte', 'vite', 'tailwindcss', 'mdsvex', 'typescript'].map((name) => [
			name,
			installed(name)
		])
	)
};

/**
 * Keeps the text of a page that isn't published out of the live site. In a production build, such a
 * page is swapped for an empty component once mdsvex has compiled it (mdsvex reads the page from
 * the file itself, so the swap has to come after it), so its text is never in the site's JavaScript
 * or HTML. The front matter is still read by the build checks. `pnpm run dev` is not changed. The
 * build checks (scripts/check-build.mjs) confirm that no unpublished text is left in the output.
 */
function unpublishedPages(): Plugin {
	return {
		name: 'unpublished-pages',
		enforce: 'post',
		apply: 'build',
		transform(code, id) {
			// Only a whole page file, not a query such as ?metadata or ?raw. Those queries read just
			// the front matter or the raw text and must be left alone.
			if (id.includes('?') || !id.endsWith('.md')) return null;
			const path = id.replaceAll('\\', '/');
			// Only Markdown inside an area folder of src/content counts as a page. The polls and the
			// files straight in src/content (reviews.md, sessions.md) are data and are left alone.
			// The (?!polls\/) part means 'not followed by polls/'.
			if (!/\/src\/content\/(?!polls\/)[^/]+\/.+\.md$/.test(path)) return null;

			// The front matter is the part between the two --- lines at the top of the file. The file is
			// read here because `code` is already compiled, and only a page with published: true stays.
			const front = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(readFileSync(id, 'utf8'));
			if (!front || /^published:\s*true\s*$/m.test(front[0])) return null;
			return { code: 'export default function Unpublished() {}', map: null };
		}
	};
}

// The build settings. `plugins` run in order: ours first, then mdsvex (turns Markdown into
// Svelte pages), Tailwind (styles) and SvelteKit itself.
export default defineConfig({
	define: {
		__BUILD_INFO__: JSON.stringify(buildInfo)
	},
	plugins: [
		unpublishedPages(),
		// The mdsvex plugins add features to Markdown pages, such as callouts and tabs
		mdsvex({
			extensions: ['.md'],
			heading_ids: true,
			unwrap_images: true,
			plugins: [
				callouts(),
				elements(),
				steps(),
				tabs(),
				emoji(),
				code_blocks(),
				diagram(),
				embeds(),
				figures(),
				anchors(),
				toc(),
				external_links(),
				references(),
				citations(),
				numbering(),
				page_data(),
				link_check()
			]
		}),
		tailwindcss(),
		sveltekit({
			// Let .md files be pages as well as .svelte files
			extensions: ['.svelte', '.md'],
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	]
});
