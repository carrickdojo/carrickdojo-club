// Finding your way around: pwd, ls, cd
import { child, getNode, listDir } from '../filesystem.ts';
import type { FsNode } from '../filesystem.ts';
import type { Command } from '../types.ts';
import { Output, parseArgs } from './helpers.ts';

// Sorting as `ls` does in a normal setup: ignoring capitals and a leading dot
const byName = (a: string, b: string) =>
	a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''), 'en', { sensitivity: 'base' }) ||
	a.localeCompare(b);

const FAKE_DATE = 'Jan  1 09:00';

export const pwd: Command = {
	name: 'pwd',
	summary: 'Show which folder you are in',
	usage: 'pwd',
	run: ({ state }) => ({ stdout: `${state.cwd}\n` })
};

interface Entry {
	name: string;
	node: FsNode;
}

const sizeOf = (node: FsNode) => (node.type === 'dir' ? 4096 : node.content.length);

function longLine(entry: Entry, width: number): string {
	const kind = entry.node.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--';
	const links = entry.node.type === 'dir' ? 2 : 1;
	const size = String(sizeOf(entry.node)).padStart(width);
	return `${kind} ${links} ninja ninja ${size} ${FAKE_DATE} ${entry.name}`;
}

// The lines for a list of entries, as `ls` would print them
function format(entries: Entry[], long: boolean, oneEach: boolean, heading: boolean): string[] {
	if (long) {
		const width = Math.max(1, ...entries.map((e) => String(sizeOf(e.node)).length));
		const lines = entries.map((e) => longLine(e, width));
		if (!heading) return lines;
		// The total is in blocks of 1 KiB, and each thing with content takes 4
		const blocks = entries.filter((e) => sizeOf(e.node) > 0).length * 4;
		return [`total ${blocks}`, ...lines];
	}
	const names = entries.map((e) => e.name);
	return oneEach ? names : names.length > 0 ? [names.join('  ')] : [];
}

export const ls: Command = {
	name: 'ls',
	summary: 'List what is in a folder',
	usage: 'ls [OPTION]... [FILE]...',
	options: [
		['-a', 'show hidden files (names that start with a dot)'],
		['-l', 'show a long list with sizes'],
		['-1', 'show one name per line']
	],
	run: ({ args, state, resolve, tty }) => {
		const out = new Output();
		const parsed = parseArgs('ls', args, { letters: 'al1' });
		if (parsed.error) return { stderr: parsed.error, status: 2 };
		const all = parsed.flags.has('a');
		const long = parsed.flags.has('l');
		const oneEach = parsed.flags.has('1') || !tty;
		const operands = parsed.operands.length > 0 ? parsed.operands : ['.'];

		const files: Entry[] = [];
		const folders: { operand: string; abs: string }[] = [];
		for (const operand of [...operands].sort(byName)) {
			const abs = resolve(operand);
			const node = getNode(state.root, abs);
			if (!node) {
				out.fail(`ls: cannot access '${operand}': No such file or directory`, 2);
			} else if (node.type === 'dir') {
				folders.push({ operand, abs });
			} else {
				files.push({ name: operand, node });
			}
		}

		let first = true;
		const section = (lines: string[]) => {
			if (!first) out.out('');
			first = false;
			for (const line of lines) out.out(line);
		};
		if (files.length > 0) section(format(files, long, oneEach, false));
		for (const { operand, abs } of folders) {
			const dir = getNode(state.root, abs);
			if (dir?.type !== 'dir') continue;
			const entries: Entry[] = [];
			if (all) {
				entries.push({ name: '.', node: dir });
				const up = getNode(state.root, resolve(`${operand}/..`));
				if (up) entries.push({ name: '..', node: up });
			}
			for (const name of listDir(state.root, abs).sort(byName)) {
				if (!all && name.startsWith('.')) continue;
				const node = child(dir, name);
				if (node) entries.push({ name, node });
			}
			const lines = format(entries, long, oneEach, true);
			section(operands.length > 1 ? [`${operand}:`, ...lines] : lines);
		}
		return out.result();
	}
};

export const cd: Command = {
	name: 'cd',
	summary: 'Go into a folder',
	usage: 'cd [DIRECTORY]',
	options: [
		['cd', 'on its own, goes to your home folder'],
		['cd ..', 'goes up one folder'],
		['cd -', 'goes back to the folder you were in before']
	],
	run: ({ args, state, resolve }) => {
		if (args.length > 1) return { stderr: 'bash: cd: too many arguments\n', status: 1 };
		const target = args[0] ?? '~';
		const dash = target === '-';
		const abs = dash ? state.oldCwd : resolve(target);
		const node = getNode(state.root, abs);
		if (!node) return { stderr: `bash: cd: ${target}: No such file or directory\n`, status: 1 };
		if (node.type !== 'dir') return { stderr: `bash: cd: ${target}: Not a directory\n`, status: 1 };
		state.oldCwd = state.cwd;
		state.cwd = abs;
		return dash ? { stdout: `${abs}\n` } : {};
	}
};
