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
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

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

/**
 * In `pnpm run dev`, sends the CORS header with the font files in `static/fonts` and the Python
 * files in `static/pyodide`. The frames that run members' code are sandboxed, so a browser only
 * loads these for them if the response says any address may. On the live site `vercel.json` does
 * the same job.
 */
function fontHeaders(): Plugin {
	return {
		name: 'font-headers',
		apply: 'serve',
		configureServer(server) {
			for (const folder of ['/fonts', '/pyodide']) {
				server.middlewares.use(folder, (_request, response, next) => {
					response.setHeader('Access-Control-Allow-Origin', '*');
					next();
				});
			}
		}
	};
}

/**
 * A fingerprint of every content page, as the module 'virtual:page-hashes': an object from the
 * page's file (such as 'src/content/team/how-to/add-a-docs-page.md') to a hash of its text below the
 * front matter. A review is saved with the hash, so an edit made afterwards is noticed. The hash
 * leaves out the front matter, because `pnpm run docs:dates` changes its dates on every commit.
 * Only hashes are in the module, never any text, so unpublished pages stay private.
 */
function pageHashes(): Plugin {
	const id = 'virtual:page-hashes';
	return {
		name: 'page-hashes',
		resolveId(source) {
			return source === id ? `\0${id}` : null;
		},
		// In `pnpm run dev`, an edited page makes the hashes out of date, so the module is thrown away
		// (with the code that imported it) and made again on the next request.
		configureServer(server) {
			server.watcher.on('change', (file) => {
				if (!file.endsWith('.md') || !file.includes('/src/content/')) return;
				const module = server.moduleGraph.getModuleById(`\0${id}`);
				if (module) server.moduleGraph.invalidateModule(module);
			});
		},
		load(loaded) {
			if (loaded !== `\0${id}`) return null;
			const hashes: Record<string, string> = {};
			// Every Markdown file in a folder of src/content, like the pages the site reads. The polls
			// and the files straight in src/content (the review log, the sessions) are not pages.
			for (const entry of readdirSync('src/content', { recursive: true, encoding: 'utf8' })) {
				const file = `src/content/${entry.replaceAll('\\', '/')}`;
				if (!file.endsWith('.md') || /^src\/content\/(polls\/|[^/]+\.md$)/.test(file)) continue;
				const text = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
				const body = text.replace(/^---\n[\s\S]*?\n---\n?/, '');
				hashes[file] = createHash('sha256').update(body.trim()).digest('hex');
			}
			return `export default ${JSON.stringify(hashes)};`;
		}
	};
}

/**
 * The typing texts the tool can type, as the module 'virtual:typing-texts': a list of quotes, poems
 * and pieces of code, each with its language, the exact text to type and where it comes from. They are read from the files in
 * src/content/typing-texts (see the typing docs page for the layout of a file).
 *
 * Only published texts are put in the module when the site is built, so a text that has not been
 * reviewed never reaches a browser (the build check looks for that too). In `pnpm run dev` every
 * text is included, so a new text can be tried before it is reviewed.
 */
function typingTexts(): Plugin {
	const id = 'virtual:typing-texts';
	let dev = false;
	return {
		name: 'typing-texts',
		configResolved(config) {
			dev = config.command === 'serve';
		},
		resolveId(source) {
			return source === id ? `\0${id}` : null;
		},
		// An edited text makes the list out of date, so it is made again on the next request
		configureServer(server) {
			server.watcher.on('change', (file) => {
				if (!file.includes('/src/content/typing-texts/')) return;
				const module = server.moduleGraph.getModuleById(`\0${id}`);
				if (module) server.moduleGraph.invalidateModule(module);
			});
		},
		load(loaded) {
			if (loaded !== `\0${id}`) return null;
			// One entry for each text the tool can type. A quote has a topic, a poem a title and author,
			// and code a category and title.
			const texts: {
				id: string;
				kind: 'quote' | 'poem' | 'code';
				language: string;
				topic: string;
				title: string;
				author: string;
				text: string;
				source: string;
			}[] = [];
			for (const name of readdirSync('src/content/typing-texts').sort()) {
				if (!name.endsWith('.md')) continue;
				const stem = name.replace(/\.md$/, '');
				const file = readFileSync(`src/content/typing-texts/${name}`, 'utf8').replaceAll(
					'\r\n',
					'\n'
				);
				const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(file);
				if (!match) continue;
				// The front matter lines look like `key: value`
				const front: Record<string, string> = {};
				for (const line of match[1].split('\n')) {
					const colon = line.indexOf(':');
					if (colon > 0) front[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
				}
				const kind = front.kind;
				if (
					(kind !== 'quote' && kind !== 'poem' && kind !== 'code') ||
					(!dev && front.published !== 'true')
				) {
					continue;
				}
				const body = match[2].trim();
				const base = { language: front.language, topic: front.topic ?? '' };
				if (kind === 'poem') {
					// A poem is the whole body, one line of the poem to a line of the file
					texts.push({
						...base,
						id: stem,
						kind,
						title: front.title.replace(/^'(.*)'$/, '$1'),
						author: front.author,
						text: body,
						source: front.citation ?? ''
					});
				} else if (kind === 'code') {
					// Code is a ## title and a fenced block for each snippet (see check-content.mjs)
					let index = 0;
					for (const snippet of body.matchAll(/^## (.+)\n+```[a-z]*\n([\s\S]*?)\n```/gm)) {
						texts.push({
							...base,
							id: `${stem}#${++index}`,
							kind,
							topic: front.code,
							title: snippet[1],
							author: '',
							text: snippet[2],
							source: ''
						});
					}
				} else {
					// Each quote is a block: the line to type, then a Source: line (see check-content.mjs)
					body.split(/\n\s*\n/).forEach((block, index) => {
						const [line, ...notes] = block.split('\n');
						const source = notes.find((note) => note.startsWith('Source: '))?.slice(8) ?? '';
						texts.push({
							...base,
							id: `${stem}#${index + 1}`,
							kind,
							title: '',
							author: '',
							text: line,
							source
						});
					});
				}
			}
			return `export default ${JSON.stringify(texts)};`;
		}
	};
}

// The build settings. `plugins` run in order: ours first, then mdsvex (turns Markdown into
// Svelte pages), Tailwind (styles) and SvelteKit itself.
export default defineConfig({
	define: {
		__BUILD_INFO__: JSON.stringify(buildInfo)
	},
	server: {
		host: '127.0.0.1'
	},
	plugins: [
		unpublishedPages(),
		pageHashes(),
		typingTexts(),
		fontHeaders(),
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
