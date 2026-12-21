// Turns a typed line into commands. It follows the main rules of the real shell (bash):
// - Words are split at spaces. Quotes keep words together: 'single' quotes keep everything as it
//   is, "double" quotes still allow $VARIABLES. A backslash takes the next character literally.
// - `~` at the start of a word is the home folder. `$HOME`, `$USER`, `$PWD` and `$?` are replaced.
// - `*` and `?` outside quotes are marked, so the engine can match them against file names.
// - `|` sends one command's output into the next, `> file` and `>> file` write it to a file,
//   `&&` runs the next command only if this one worked, and `;` runs the next one anyway.
// - `#` starts a comment, to the end of the line.
// Things the real shell has that this one doesn't (`||`, `&`, `<`, `$(...)`) say so clearly.

export class ParseError extends Error {}

// What `$NAME` and `~` become
export interface ParseEnv {
	vars: Record<string, string>;
	home: string;
	status: number;
}

export interface Word {
	text: string;
	// Does it have a `*` or `?` outside quotes?
	glob: boolean;
}

export type Operator = '|' | '>' | '>>' | '&&' | ';';

export type Token = ({ kind: 'word' } & Word) | { kind: 'op'; op: Operator };

export interface SimpleCommand {
	words: Word[];
	redirect?: { append: boolean; target: Word };
}

// Commands joined with `|`, and how it joins to the next pipeline
export interface Step {
	pipeline: SimpleCommand[];
	next: 'and' | 'seq' | null;
}

const NAME_START = /[A-Za-z_]/;
const NAME_PART = /[A-Za-z0-9_]/;

// Reads a `$NAME`, `${NAME}` or `$?` starting at the `$`. Returns what it becomes and where to go on.
function readVariable(line: string, at: number, env: ParseEnv): { value: string; next: number } {
	const after = line[at + 1];
	if (after === '?') return { value: String(env.status), next: at + 2 };
	let name: string;
	let next: number;
	if (after === '{') {
		const close = line.indexOf('}', at);
		if (close === -1) throw new ParseError('bad substitution');
		name = line.slice(at + 2, close);
		next = close + 1;
	} else if (after !== undefined && NAME_START.test(after)) {
		next = at + 1;
		while (next < line.length && NAME_PART.test(line[next] ?? '')) next += 1;
		name = line.slice(at + 1, next);
	} else {
		return { value: '$', next: at + 1 };
	}
	return { value: Object.hasOwn(env.vars, name) ? (env.vars[name] ?? '') : '', next };
}

export function tokenize(line: string, env: ParseEnv): Token[] {
	const tokens: Token[] = [];
	let text = '';
	let started = false;
	let glob = false;
	let i = 0;

	const flush = () => {
		if (started) tokens.push({ kind: 'word', text, glob });
		text = '';
		started = false;
		glob = false;
	};

	while (i < line.length) {
		const c = line[i] ?? '';
		const next = line[i + 1];

		if (c === ' ' || c === '\t') {
			flush();
			i += 1;
		} else if (c === '#' && !started) {
			break;
		} else if (c === "'") {
			const close = line.indexOf("'", i + 1);
			if (close === -1) throw new ParseError("unexpected EOF while looking for matching `''");
			text += line.slice(i + 1, close);
			started = true;
			i = close + 1;
		} else if (c === '"') {
			started = true;
			i += 1;
			for (;;) {
				const d = line[i];
				if (d === undefined) throw new ParseError('unexpected EOF while looking for matching `"\'');
				if (d === '"') {
					i += 1;
					break;
				}
				const after = line[i + 1];
				if (d === '\\' && after !== undefined && '"\\$`'.includes(after)) {
					text += after;
					i += 2;
				} else if (d === '$') {
					const read = readVariable(line, i, env);
					text += read.value;
					i = read.next;
				} else {
					text += d;
					i += 1;
				}
			}
		} else if (c === '\\') {
			started = true;
			if (next !== undefined) text += next;
			i += 2;
		} else if (c === '$') {
			started = true;
			if (next === '(') throw new ParseError('command substitution $(...) is not available here');
			const read = readVariable(line, i, env);
			text += read.value;
			i = read.next;
		} else if (c === '~' && !started && (next === undefined || next === '/' || next === ' ')) {
			started = true;
			text += env.home;
			i += 1;
		} else if (c === '|') {
			if (next === '|') throw new ParseError("syntax error near unexpected token `||'");
			flush();
			tokens.push({ kind: 'op', op: '|' });
			i += 1;
		} else if (c === '&') {
			if (next !== '&') throw new ParseError('running in the background (&) is not available here');
			flush();
			tokens.push({ kind: 'op', op: '&&' });
			i += 2;
		} else if (c === ';') {
			flush();
			tokens.push({ kind: 'op', op: ';' });
			i += 1;
		} else if (c === '>') {
			flush();
			const append = next === '>';
			tokens.push({ kind: 'op', op: append ? '>>' : '>' });
			i += append ? 2 : 1;
		} else if (c === '<') {
			throw new ParseError('reading input from a file (<) is not available here');
		} else {
			if (c === '*' || c === '?') glob = true;
			text += c;
			started = true;
			i += 1;
		}
	}
	flush();
	return tokens;
}

function unexpected(token: string): ParseError {
	return new ParseError(`syntax error near unexpected token \`${token}'`);
}

// Groups the tokens into steps: commands joined by `|`, and steps joined by `&&` or `;`
export function parse(tokens: Token[]): Step[] {
	const steps: Step[] = [];
	let pipeline: SimpleCommand[] = [];
	let current: SimpleCommand = { words: [] };
	let redirectAppend: boolean | null = null;

	for (const token of tokens) {
		if (token.kind === 'word') {
			if (redirectAppend === null) {
				current.words.push({ text: token.text, glob: token.glob });
			} else {
				current.redirect = {
					append: redirectAppend,
					target: { text: token.text, glob: false }
				};
				redirectAppend = null;
			}
			continue;
		}
		if (token.op === '>' || token.op === '>>') {
			if (redirectAppend !== null) throw unexpected(token.op);
			redirectAppend = token.op === '>>';
			continue;
		}
		if (redirectAppend !== null) throw unexpected(token.op);
		const empty = current.words.length === 0 && !current.redirect;
		if (empty) throw unexpected(token.op);
		pipeline.push(current);
		current = { words: [] };
		if (token.op !== '|') {
			steps.push({ pipeline, next: token.op === '&&' ? 'and' : 'seq' });
			pipeline = [];
		}
	}

	if (redirectAppend !== null) throw unexpected('newline');
	const empty = current.words.length === 0 && !current.redirect;
	if (!empty) {
		pipeline.push(current);
		steps.push({ pipeline, next: null });
		return steps;
	}
	// Nothing after the last operator: a trailing `;` is fine, a trailing `|` or `&&` is not
	const last = steps[steps.length - 1];
	if (pipeline.length > 0 || last?.next === 'and') {
		throw new ParseError('syntax error: unexpected end of file');
	}
	if (last) last.next = null;
	return steps;
}

// Turns a pattern with `*` and `?` into a regular expression that matches a whole name
export function globToRegExp(pattern: string): RegExp {
	let source = '';
	for (const ch of pattern) {
		if (ch === '*') source += '[^/]*';
		else if (ch === '?') source += '[^/]';
		else source += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
	}
	return new RegExp(`^${source}$`);
}
