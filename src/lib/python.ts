// A "Python" project: its code, how it runs in the sandbox, and the words that come back. Used by the
// server (checking what is saved) and the browser (the editor). It holds no secrets.
//
// How Python runs here (the frame is PythonFrame.svelte, the script inside it is python-runner.ts):
// 1. Python is Pyodide, the real Python made to run in a browser. Its files are copied into
//    `static/pyodide` when the site is built (`scripts/copy-pyodide.mjs`) and served from our own site.
// 2. It runs in a Web Worker inside a sandboxed frame, like the web page tool, with a Content
//    Security Policy that allows reading only that one folder of our own site. The code can send
//    nothing anywhere else. A worker means a program that never ends cannot freeze the page, and
//    Stop (or the time limit) simply throws the frame away.
// 3. `input()` cannot wait for a person inside a worker. So when the program asks for an answer,
//    it stops, the page asks the person, and then the program runs again from the top with the
//    answers so far. Output the page already shows is not shown twice. That is "replay".
import { dataTooBig } from '#lib/projects.ts';

// The version of Pyodide this site uses. It is part of the address its files are served from, so a
// new version never mixes with files a browser kept from an old one. `scripts/copy-pyodide.mjs`
// stops the build if this does not match the installed package, so change both together.
export const PYODIDE_VERSION = '314.0.8';

// What a Python project stores
export type PythonData = { code: string };

// The program a new project starts with. It works as soon as you press Run, and it uses input()
// so a new ninja sees how the page asks for an answer.
export const STARTER: PythonData = {
	code: '# Hello, ninja! Press Run to start.\nname = input("What is your name? ")\nprint("Hello,", name + "!")\n\nfor number in range(1, 4):\n    print(number, "times 2 is", number * 2)\n'
};

// Makes saved or submitted data safe to use: one piece of text and nothing else. Anything missing or
// not text becomes empty, so a damaged project still opens.
export function cleanPython(value: unknown): PythonData {
	const record =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
	return { code: typeof record.code === 'string' ? record.code : '' };
}

// True if the program is more than a project may hold
export function tooBig(data: PythonData): boolean {
	return dataTooBig(data);
}

// The limits on one run (club rules). The time limit counts only while the program is working,
// not while it waits for an answer. The printed text is counted in letters.
export const RUN_SECONDS = 20;
export const MAX_OUTPUT = 200_000;
export const MAX_ANSWERS = 200;
export const MAX_ANSWER_LENGTH = 1000;

// Where the Pyodide files are on our own site
export const pyodideBase = (origin: string): string => `${origin}/pyodide/${PYODIDE_VERSION}/`;

// The Content Security Policy for the frame. Everything is blocked (`default-src 'none'`), then
// three things come back: the frame's own script, the Pyodide folder on our site (to run its
// scripts and read its files), and the browser's own WebAssembly, which Python is made of.
// `worker-src blob:` lets the frame start the worker that runs Python. A worker made from a blob
// follows the same policy, so the program still cannot reach any other address.
export const policy = (origin: string): string =>
	[
		"default-src 'none'",
		`script-src 'unsafe-inline' 'wasm-unsafe-eval' ${pyodideBase(origin)}`,
		`connect-src ${pyodideBase(origin)}`,
		'worker-src blob:',
		"form-action 'none'",
		"base-uri 'none'"
	].join('; ');

// ---- messages from the frame ----

// What the page keeps of a message from the frame. Anything that is not one of these is dropped.
export type PyMessage =
	| { type: 'ready' }
	| { type: 'running' }
	| { type: 'out'; text: string; err: boolean }
	| { type: 'need-input' }
	| { type: 'done' }
	| { type: 'error'; name: string; message: string; line?: number }
	| { type: 'flood' }
	| { type: 'failed'; message: string };

export function toPyMessage(data: unknown): PyMessage | undefined {
	if (typeof data !== 'object' || data === null) return undefined;
	const { py, type, text, err, name, message, line } = data as Record<string, unknown>;
	if (py !== true) return undefined;
	if (type === 'ready' || type === 'running' || type === 'need-input' || type === 'done')
		return { type };
	if (type === 'flood') return { type };
	if (type === 'out' && typeof text === 'string') {
		return { type, text: text.slice(0, MAX_OUTPUT), err: err === true };
	}
	if (type === 'failed') {
		return { type, message: typeof message === 'string' ? message.slice(0, 500) : '' };
	}
	if (type === 'error' && typeof name === 'string' && typeof message === 'string') {
		return {
			type,
			name: name.slice(0, 100),
			message: message.slice(0, 2000),
			line: typeof line === 'number' && line > 0 ? Math.floor(line) : undefined
		};
	}
	return undefined;
}

// ---- errors in words a beginner can use ----

// Python words its errors in its own way. Each line says what to look for in the message and what
// it means for a beginner. The first one that matches is used. The original message stays in the
// text, because it is useful.
const HINTS: [string | RegExp, RegExp, (match: RegExpMatchArray) => string][] = [
	[
		/SyntaxError|IndentationError|TabError/,
		/expected ':'/,
		() => 'A line that starts a block (if, for, while, def) must end with a colon (:).'
	],
	[
		/SyntaxError|IndentationError|TabError/,
		/indent/i,
		() => 'The lines inside a block must be indented by the same amount (four spaces is usual).'
	],
	[
		/SyntaxError/,
		/was never closed|unterminated|EOF/i,
		() => 'A bracket or a quote was opened but never closed.'
	],
	[
		/SyntaxError/,
		/.*/,
		() => 'There is a typo in the code, such as a missing bracket, quote or colon.'
	],
	[
		'NameError',
		/name '(.+)' is not defined/,
		(match) =>
			`Python does not know the name "${match[1]}". Check the spelling, and that you made it before you use it.`
	],
	[
		'TypeError',
		/can only concatenate str|must be str, not int|unsupported operand/,
		() =>
			'You cannot join text and a number with +. Turn the number into text with str(), or use a comma in print.'
	],
	['TypeError', /.*/, () => 'You used a value in a way that does not suit its type.'],
	[
		'ValueError',
		/invalid literal for int|could not convert string to float/,
		() => 'int() and float() need something that looks like a number, such as "42".'
	],
	['ZeroDivisionError', /.*/, () => 'You divided by zero, which cannot be done.'],
	[
		'IndexError',
		/.*/,
		() =>
			'You asked for a place in the list that does not exist. Lists start at 0, so a list of 3 things ends at place 2.'
	],
	['KeyError', /.*/, () => 'That key is not in the dictionary. Check the spelling.'],
	[
		'ModuleNotFoundError',
		/.*/,
		() => 'That module is not here. The standard Python library is, but extra packages are not.'
	],
	[
		'RecursionError',
		/.*/,
		() => 'A function kept calling itself and never stopped. Check that it has a way to finish.'
	]
];

// The words to show for an error from the program: the line (when known), what happened, and a hint
export function describeError(name: string, message: string, line?: number): string {
	const what = message ? `${name}: ${message}` : name;
	const where = line ? `Line ${line}: ` : '';
	for (const [kind, pattern, hint] of HINTS) {
		const kindMatches = typeof kind === 'string' ? kind === name : kind.test(name);
		const found = message.match(pattern);
		if (kindMatches && found) return `${where}${what}\n${hint(found)}`;
	}
	return `${where}${what}`;
}
