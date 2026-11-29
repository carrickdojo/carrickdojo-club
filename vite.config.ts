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
import { defineConfig } from 'vite';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Installed version of a package, read from node_modules at build time
const installed = (name: string): string =>
	(JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')) as { version: string })
		.version;

function git(args: string[]): string {
	try {
		return execFileSync('git', args, {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
			timeout: 60_000
		}).trim();
	} catch {
		return '';
	}
}

/**
 * When each docs page was first and last changed, from git history: { path: { created, updated } }.
 * Vercel only clones the last few commits, which would give wrong dates. The repo is public, so
 * fetch the rest. If the history still isn't complete, return nothing rather than wrong dates.
 */
function docDates(): Record<string, { created: string; updated: string }> {
	const isShallow = () => git(['rev-parse', '--is-shallow-repository']) === 'true';
	if (isShallow()) git(['fetch', '--unshallow', '--quiet']);
	if (isShallow()) return {};

	// Newest commit first: a file's first sighting is its last change, its final one its creation
	const log = git(['log', '--format=%x00%cs', '--name-only', '--', 'src/content/docs']);
	const dates: Record<string, { created: string; updated: string }> = {};
	let date = '';

	for (const line of log.split('\n')) {
		if (line.startsWith('\0')) {
			date = line.slice(1);
		} else if (line.endsWith('.md')) {
			const entry = dates[line];
			if (entry) entry.created = date;
			else dates[line] = { created: date, updated: date };
		}
	}
	return dates;
}

const buildInfo = {
	built: new Date().toISOString(),
	commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
	branch: process.env.VERCEL_GIT_COMMIT_REF ?? 'local',
	node: process.version,
	packages: Object.fromEntries(
		['@sveltejs/kit', 'svelte', 'vite', 'tailwindcss', 'mdsvex', 'typescript'].map((name) => [
			name,
			installed(name)
		])
	)
};

export default defineConfig({
	define: {
		__BUILD_INFO__: JSON.stringify(buildInfo),
		__DOC_DATES__: JSON.stringify(docDates())
	},
	plugins: [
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
