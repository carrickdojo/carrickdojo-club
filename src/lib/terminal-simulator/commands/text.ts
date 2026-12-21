// Working with text, and finding things: grep, head, tail, wc, find
import { FsError, baseName, getNode, readFile, walk } from '../filesystem.ts';
import { globToRegExp } from '../parser.ts';
import type { Command } from '../types.ts';
import { Output, parseArgs, splitLines } from './helpers.ts';

// Reads each named file. A missing file is reported and skipped. With no names, the piped text is used.
function sources(
	command: string,
	operands: string[],
	stdin: string | null,
	read: (operand: string) => string,
	out: Output
): { name: string | null; text: string }[] | null {
	if (operands.length === 0) {
		if (stdin !== null) return [{ name: null, text: stdin }];
		out.fail(`${command}: no input. Give a file name, or pipe something in with |`, 2);
		return null;
	}
	const found: { name: string | null; text: string }[] = [];
	for (const operand of operands) {
		try {
			found.push({ name: operand, text: read(operand) });
		} catch (error) {
			if (!(error instanceof FsError)) throw error;
			out.fail(`${command}: ${operand}: ${error.message}`);
		}
	}
	return found;
}

export const grep: Command = {
	name: 'grep',
	summary: 'Show the lines that contain some text',
	usage: 'grep [OPTION]... PATTERN [FILE]...',
	options: [
		['-i', 'ignore capital letters'],
		['-n', 'show line numbers'],
		['-v', 'show the lines that do not match'],
		['-c', 'count the matching lines']
	],
	run: ({ args, stdin, state, resolve }) => {
		const parsed = parseArgs('grep', args, { letters: 'invc' });
		if (parsed.error) return { stderr: parsed.error, status: 2 };
		const [pattern, ...files] = parsed.operands;
		if (pattern === undefined) {
			return {
				stderr:
					"Usage: grep [OPTION]... PATTERN [FILE]...\nTry 'grep --help' for more information.\n",
				status: 2
			};
		}
		let regex: RegExp;
		try {
			if (pattern.length > 200) throw new SyntaxError('too long');
			regex = new RegExp(pattern, parsed.flags.has('i') ? 'i' : '');
		} catch {
			return { stderr: `grep: invalid pattern '${pattern}'\n`, status: 2 };
		}

		const out = new Output();
		const inputs = sources('grep', files, stdin, (f) => readFile(state.root, resolve(f)), out);
		if (!inputs) return out.result();
		const invert = parsed.flags.has('v');
		let matched = false;
		for (const { name, text } of inputs) {
			const prefix = inputs.length > 1 && name ? `${name}:` : '';
			let count = 0;
			splitLines(text).forEach((line, index) => {
				if (regex.test(line) === invert) return;
				count += 1;
				matched = true;
				if (parsed.flags.has('c')) return;
				const number = parsed.flags.has('n') ? `${index + 1}:` : '';
				out.out(`${prefix}${number}${line}`);
			});
			if (parsed.flags.has('c')) out.out(`${prefix}${count}`);
		}
		if (out.status === 0 && !matched) out.status = 1;
		return out.result();
	}
};

// `head` and `tail` differ only in which end of the lines they show
function topOrBottom(name: 'head' | 'tail'): Command {
	return {
		name,
		summary: name === 'head' ? 'Show the first lines of a file' : 'Show the last lines of a file',
		usage: `${name} [OPTION]... [FILE]...`,
		options: [['-n NUMBER', 'how many lines to show (the default is 10)']],
		run: ({ args, stdin, state, resolve }) => {
			const parsed = parseArgs(name, args, { withValue: 'n', numeric: true });
			if (parsed.error) return { stderr: parsed.error, status: 1 };
			const given = parsed.values.n ?? '10';
			if (!/^\d+$/.test(given))
				return { stderr: `${name}: invalid number of lines: '${given}'\n`, status: 1 };
			const count = Number(given);
			const out = new Output();
			const inputs = sources(
				name,
				parsed.operands,
				stdin,
				(f) => readFile(state.root, resolve(f)),
				out
			);
			if (!inputs) return out.result();
			inputs.forEach(({ name: file, text }, index) => {
				if (inputs.length > 1 && file) out.out(`${index > 0 ? '\n' : ''}==> ${file} <==`);
				const lines = splitLines(text);
				const shown =
					name === 'head' ? lines.slice(0, count) : lines.slice(Math.max(0, lines.length - count));
				for (const line of count === 0 ? [] : shown) out.out(line);
			});
			return out.result();
		}
	};
}

export const head = topOrBottom('head');
export const tail = topOrBottom('tail');

export const wc: Command = {
	name: 'wc',
	summary: 'Count lines, words and letters',
	usage: 'wc [OPTION]... [FILE]...',
	options: [
		['-l', 'count lines'],
		['-w', 'count words'],
		['-c', 'count bytes (letters)']
	],
	run: ({ args, stdin, state, resolve }) => {
		const parsed = parseArgs('wc', args, { letters: 'lwc' });
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		const out = new Output();
		const inputs = sources(
			'wc',
			parsed.operands,
			stdin,
			(f) => readFile(state.root, resolve(f)),
			out
		);
		if (!inputs) return out.result();

		const none = !parsed.flags.has('l') && !parsed.flags.has('w') && !parsed.flags.has('c');
		const columns = [
			...(none || parsed.flags.has('l') ? ['l'] : []),
			...(none || parsed.flags.has('w') ? ['w'] : []),
			...(none || parsed.flags.has('c') ? ['c'] : [])
		];
		const counts = inputs.map(({ name, text }) => ({
			name,
			l: (text.match(/\n/g) ?? []).length,
			w: text.split(/\s+/).filter(Boolean).length,
			c: new TextEncoder().encode(text).length
		}));
		if (counts.length > 1) {
			counts.push({
				name: 'total',
				l: counts.reduce((sum, c) => sum + c.l, 0),
				w: counts.reduce((sum, c) => sum + c.w, 0),
				c: counts.reduce((sum, c) => sum + c.c, 0)
			});
		}
		// Real `wc` pads the numbers to the width of the biggest file size
		const fromFiles = parsed.operands.length > 0;
		let width = 7;
		if (columns.length === 1 && counts.length === 1) width = 1;
		else if (fromFiles) width = String(Math.max(...counts.map((c) => c.c))).length;
		for (const count of counts) {
			const numbers = columns.map((column) =>
				String(count[column as 'l' | 'w' | 'c']).padStart(width)
			);
			out.out([...numbers, ...(count.name ? [count.name] : [])].join(' '));
		}
		return out.result();
	}
};

export const find: Command = {
	name: 'find',
	summary: 'Look for files and folders by name',
	usage: 'find [FOLDER]... [-name PATTERN] [-type f|d]',
	options: [
		['-name PATTERN', 'match names, such as "*.txt" (use quotes around the pattern)'],
		['-type f', 'only files'],
		['-type d', 'only folders']
	],
	run: ({ args, state, resolve }) => {
		const out = new Output();
		const starts: string[] = [];
		let i = 0;
		while (i < args.length && !(args[i] ?? '').startsWith('-')) {
			starts.push(args[i] ?? '');
			i += 1;
		}
		let name: RegExp | null = null;
		let type: string | null = null;
		for (; i < args.length; i += 2) {
			const test = args[i];
			const value = args[i + 1];
			if (test === '-name' && value !== undefined) name = globToRegExp(value);
			else if (test === '-type' && (value === 'f' || value === 'd')) type = value;
			else if (test === '-name' || test === '-type') {
				return { stderr: `find: missing argument to \`${test}'\n`, status: 1 };
			} else {
				return { stderr: `find: unknown predicate \`${test}'\n`, status: 1 };
			}
		}

		for (const start of starts.length > 0 ? starts : ['.']) {
			const abs = resolve(start);
			if (!getNode(state.root, abs)) {
				out.fail(`find: '${start}': No such file or directory`);
				continue;
			}
			const shown = start.replace(/(.)\/+$/, '$1');
			for (const path of walk(state.root, abs)) {
				const node = getNode(state.root, path);
				if (!node) continue;
				if (type === 'f' && node.type !== 'file') continue;
				if (type === 'd' && node.type !== 'dir') continue;
				const label =
					path === abs
						? shown
						: `${shown === '/' ? '' : shown}${path.slice(abs === '/' ? 0 : abs.length)}`;
				const own = path === abs ? baseName(label) || label : baseName(path);
				if (name && !name.test(own)) continue;
				out.out(label);
			}
		}
		return out.result();
	}
};
