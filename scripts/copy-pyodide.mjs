// Copies the Pyodide files (Python for the browser) from node_modules into static/pyodide, so the
// site can serve them from its own address. Runs before `pnpm run dev` and `pnpm run build`
// (pnpm runs it as "predev" and "prebuild"), and by hand with: node scripts/copy-pyodide.mjs
//
// The files are about 13 MB, so they are not kept in git: they are copied here from the package
// and static/pyodide is ignored by git. They go in a folder named for the version (such as
// static/pyodide/314.0.8), so a browser that kept files from an old version never mixes them with
// a new one. PYODIDE_VERSION in src/lib/python.ts must match the installed package. If it does
// not, this stops with a message, so the two can never get out of step.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';

// The files the Python tool needs. The rest of the package (types, maps, demo pages) is left out.
const FILES = [
	'pyodide.js',
	'pyodide.asm.mjs',
	'pyodide.asm.wasm',
	'python_stdlib.zip',
	'pyodide-lock.json'
];
const source = 'node_modules/pyodide';

if (!existsSync(`${source}/package.json`)) {
	console.error('Pyodide is not installed. Run: pnpm install');
	process.exit(1);
}
const installed = JSON.parse(readFileSync(`${source}/package.json`, 'utf8')).version;
const wanted = /PYODIDE_VERSION = '([^']+)'/.exec(readFileSync('src/lib/python.ts', 'utf8'))?.[1];
if (installed !== wanted) {
	console.error(
		`Pyodide ${installed} is installed, but src/lib/python.ts says ${wanted}. ` +
			'Change PYODIDE_VERSION to match (and the version in package.json).'
	);
	process.exit(1);
}

const target = `static/pyodide/${installed}`;
if (FILES.every((name) => existsSync(`${target}/${name}`))) {
	console.log(`Pyodide ${installed} is already in ${target}`);
} else {
	// Start clean, so files from an older version are not left behind
	rmSync('static/pyodide', { recursive: true, force: true });
	mkdirSync(target, { recursive: true });
	for (const name of FILES) copyFileSync(`${source}/${name}`, `${target}/${name}`);
	console.log(`Copied Pyodide ${installed} to ${target}`);
}
