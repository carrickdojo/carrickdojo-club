// The programs that `apt install` switches on: cowsay, tree and neofetch.
import { child, getNode } from '../filesystem.ts';
import type { DirNode } from '../filesystem.ts';
import type { Command } from '../types.ts';
import { Output, parseArgs, splitLines } from './helpers.ts';

const COW = [
	'        \\   ^__^',
	'         \\  (oo)\\_______',
	'            (__)\\       )\\/\\',
	'                ||----w |',
	'                ||     ||'
];
const BUBBLE_WIDTH = 39;
const MAX_BUBBLE_LINES = 30;

// Breaks the text into lines that fit in the bubble
function wrap(text: string): string[] {
	const result: string[] = [];
	for (const line of splitLines(text.replace(/\t/g, '    '))) {
		let current = '';
		for (let word of line.split(/\s+/).filter(Boolean)) {
			while (word.length > BUBBLE_WIDTH) {
				if (current) result.push(current);
				result.push(word.slice(0, BUBBLE_WIDTH));
				current = '';
				word = word.slice(BUBBLE_WIDTH);
			}
			if (current && current.length + 1 + word.length > BUBBLE_WIDTH) {
				result.push(current);
				current = word;
			} else {
				current = current ? `${current} ${word}` : word;
			}
		}
		result.push(current);
	}
	return result.slice(0, MAX_BUBBLE_LINES);
}

export const cowsay: Command = {
	name: 'cowsay',
	package: 'cowsay',
	summary: 'A cow that says what you tell it',
	usage: 'cowsay MESSAGE...',
	run: ({ args, stdin }) => {
		const text = args.length > 0 ? args.join(' ') : (stdin ?? '');
		if (text.trim() === '') {
			return { stderr: 'cowsay: give the cow some words, for example: cowsay Hello\n', status: 1 };
		}
		const lines = wrap(text);
		const width = Math.max(...lines.map((line) => line.length));
		const out = new Output();
		out.out(` ${'_'.repeat(width + 2)}`);
		lines.forEach((line, index) => {
			const [left, right] =
				lines.length === 1
					? ['<', '>']
					: index === 0
						? ['/', '\\']
						: index === lines.length - 1
							? ['\\', '/']
							: ['|', '|'];
			out.out(`${left} ${line.padEnd(width)} ${right}`);
		});
		out.out(` ${'-'.repeat(width + 2)}`);
		for (const line of COW) out.out(line);
		return out.result();
	}
};

const byName = (a: string, b: string) =>
	a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''), 'en', { sensitivity: 'base' }) ||
	a.localeCompare(b);

export const tree: Command = {
	name: 'tree',
	package: 'tree',
	summary: 'Show folders and files as a tree',
	usage: 'tree [-a] [FOLDER]',
	options: [['-a', 'show hidden files too']],
	run: ({ args, state, resolve }) => {
		const parsed = parseArgs('tree', args, { letters: 'a' });
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		const all = parsed.flags.has('a');
		const out = new Output();
		const shown = parsed.operands[0] ?? '.';
		const top = getNode(state.root, resolve(shown));
		if (top?.type !== 'dir') {
			out.out(`${shown}  [error opening dir]`);
			out.out('');
			out.out('0 directories, 0 files');
			out.status = 2;
			return out.result();
		}
		let folders = 0;
		let files = 0;
		const draw = (dir: DirNode, prefix: string) => {
			const names = Object.keys(dir.children)
				.filter((name) => all || !name.startsWith('.'))
				.sort(byName);
			names.forEach((name, index) => {
				const last = index === names.length - 1;
				out.out(`${prefix}${last ? '└── ' : '├── '}${name}`);
				const node = child(dir, name);
				if (node?.type === 'dir') {
					folders += 1;
					draw(node, `${prefix}${last ? '    ' : '│   '}`);
				} else {
					files += 1;
				}
			});
		};
		out.out(shown);
		draw(top, '');
		out.out('');
		out.out(
			`${folders} ${folders === 1 ? 'directory' : 'directories'}, ${files} ${files === 1 ? 'file' : 'files'}`
		);
		return out.result();
	}
};

export const neofetch: Command = {
	name: 'neofetch',
	package: 'neofetch',
	summary: 'Show facts about the (pretend) computer',
	usage: 'neofetch',
	run: () => {
		const out = new Output();
		for (const line of [
			'ninja@dojo',
			'----------',
			'OS: CarrickDojo Simulated Linux',
			'Host: Your browser',
			'Kernel: 6.8.0-simulated',
			'Shell: bash 5.2',
			'Terminal: terminal-simulator',
			'Memory: as much as the browser tab has'
		]) {
			out.out(line);
		}
		return out.result();
	}
};
