// The terminal simulator's engine: give it a line, get back what a real terminal would print.
//
//   const terminal = createTerminal();
//   const result = terminal.run('ls -l');   // result.lines are the lines to show
//   terminal.prompt();                      // 'ninja@dojo:~$ '
//   terminal.complete('cat no');            // Tab: { line: 'cat notes.txt ', options: [] }
//
// It knows nothing about the page: the screen (TerminalSimulator.svelte) only shows what this
// returns. Everything happens on a fake file system in memory (see filesystem.ts), so no typed
// command can touch a real file, the network, or anything outside the tab.
import { DEFAULT_PACKAGES } from './commands/admin.ts';
import { COMMANDS } from './commands/index.ts';
import {
	FsError,
	HOME,
	child,
	createStarterFs,
	getNode,
	parentPath,
	resolvePath,
	writeFile
} from './filesystem.ts';
import { ParseError, globToRegExp, parse, tokenize } from './parser.ts';
import type { ParseEnv, SimpleCommand, Word } from './parser.ts';
import type {
	Command,
	CommandContext,
	CommandResult,
	EditRequest,
	OutputLine,
	TerminalState
} from './types.ts';

export type { EditRequest, OutputLine, TerminalState } from './types.ts';

const USER = 'ninja';
const HOST = 'dojo';
const MAX_LINE_LENGTH = 500;
const MAX_HISTORY = 200;
const MAX_OUTPUT_LINES = 500;

export const WELCOME_LINES = [
	'Welcome to the CarrickDojo terminal simulator.',
	'Type help to see the commands. Nothing you type here affects your computer.',
	''
];

export interface RunResult {
	lines: OutputLine[];
	// Clear the screen before showing `lines`
	clear: boolean;
	// 0 means the last command worked
	status: number;
	prompt: string;
	// Open the editor on this file (the last thing on the line was `nano`)
	edit?: EditRequest;
}

// What Tab gives back: the line with as much filled in as is certain, and the choices if there are several
export interface Completion {
	line: string;
	options: string[];
}

export interface Terminal {
	run: (line: string) => RunResult;
	complete: (line: string) => Completion;
	prompt: () => string;
	history: () => readonly string[];
	// Saves what the editor wrote. Gives back an error message, or null if it worked.
	saveFile: (path: string, content: string) => string | null;
	// The whole state, to save. It is a copy: changing it changes nothing here.
	getState: () => TerminalState;
}

const commandMap = new Map(COMMANDS.map((command) => [command.name, command]));

export function newState(): TerminalState {
	return {
		root: createStarterFs(),
		cwd: HOME,
		oldCwd: HOME,
		history: [],
		installed: [...DEFAULT_PACKAGES],
		status: 0
	};
}

// The folder as shown in the prompt, with the home folder as `~`
function shortPath(cwd: string): string {
	if (cwd === HOME) return '~';
	return cwd.startsWith(`${HOME}/`) ? `~${cwd.slice(HOME.length)}` : cwd;
}

function toLines(text: string, error: boolean): OutputLine[] {
	if (text === '') return [];
	const parts = text.split('\n');
	if (parts[parts.length - 1] === '') parts.pop();
	return parts.map((part) => (error ? { text: part, error } : { text: part }));
}

function helpText(command: Command): string {
	let text = `Usage: ${command.usage}\n${command.summary}\n`;
	if (command.options && command.options.length > 0) {
		const width = Math.max(...command.options.map(([flag]) => flag.length));
		text += '\nOptions:\n';
		for (const [flag, what] of command.options) text += `  ${flag.padEnd(width)}  ${what}\n`;
	}
	return text;
}

// Replaces `!!` (the last command) and `!5` (command number 5) with what they stand for
function expandHistory(line: string, history: string[]): { line: string } | { missing: string } {
	let missing = '';
	const replaced = line.replace(/!!|!(\d+)/g, (found, number: string | undefined) => {
		const index = number === undefined ? history.length - 1 : Number(number) - 1;
		const earlier = history[index];
		if (earlier === undefined) {
			missing ||= found;
			return found;
		}
		return earlier;
	});
	return missing ? { missing } : { line: replaced };
}

export function createTerminal(saved?: TerminalState): Terminal {
	const state: TerminalState = saved ? structuredClone(saved) : newState();
	const resolve = (path: string) => resolvePath(state.cwd, path);
	const prompt = () => `${USER}@${HOST}:${shortPath(state.cwd)}$ `;

	// If the folder you were in has been removed, step up to one that is still there
	function repairFolders(): void {
		const isDir = (path: string) => getNode(state.root, path)?.type === 'dir';
		while (state.cwd !== '/' && !isDir(state.cwd)) state.cwd = parentPath(state.cwd);
		if (!isDir(state.oldCwd)) state.oldCwd = state.cwd;
	}

	function parseEnv(): ParseEnv {
		return {
			home: HOME,
			status: state.status,
			vars: {
				HOME,
				USER,
				PWD: state.cwd,
				OLDPWD: state.oldCwd,
				SHELL: '/bin/bash',
				HOSTNAME: HOST
			}
		};
	}

	// The names that a pattern such as `*.txt` stands for, or none
	function globMatches(pattern: string): string[] {
		const cut = pattern.lastIndexOf('/');
		const folder = pattern.slice(0, cut + 1);
		const namePattern = pattern.slice(cut + 1);
		if (/[*?]/.test(folder)) return [];
		const dir = getNode(state.root, resolve(folder === '' ? '.' : folder));
		if (dir?.type !== 'dir') return [];
		const regex = globToRegExp(namePattern);
		return Object.keys(dir.children)
			.sort()
			.filter((name) => regex.test(name) && (namePattern.startsWith('.') || !name.startsWith('.')))
			.map((name) => folder + name);
	}

	function expandWords(words: Word[]): string[] {
		return words.flatMap((word) => {
			if (!word.glob) return [word.text];
			const matches = globMatches(word.text);
			return matches.length > 0 ? matches : [word.text];
		});
	}

	// A command can be used unless it comes from a package that is not installed
	const isAvailable = (command: Command) =>
		command.package === undefined || state.installed.includes(command.package);

	function runCommand(
		command: Command,
		args: string[],
		stdin: string | null,
		tty: boolean,
		elevated: boolean
	) {
		if (!command.ownHelp && args.includes('--help')) return { stdout: helpText(command) };
		const context: CommandContext = {
			args,
			stdin,
			tty,
			state,
			resolve,
			commands: COMMANDS.filter(isAvailable),
			elevated,
			resetFiles: () => {
				state.installed = [...DEFAULT_PACKAGES];
				state.root = createStarterFs();
				state.cwd = HOME;
				state.oldCwd = HOME;
			}
		};
		return command.run(context);
	}

	// Runs commands joined by `|`. Returns the status of the last one.
	function runPipeline(
		pipeline: SimpleCommand[],
		lines: OutputLine[]
	): { status: number; clear: boolean; edit?: EditRequest } {
		let input: string | null = null;
		let status = 0;
		let clear = false;
		let edit: EditRequest | undefined;

		pipeline.forEach((simple, position) => {
			const last = position === pipeline.length - 1;
			const toFile = simple.redirect;
			const words = expandWords(simple.words);
			const redirectTarget = toFile?.target.text ?? '';

			// The file is opened (and emptied) before the command runs, as in the real shell
			if (toFile) {
				const problem = tryWrite(redirectTarget, '', toFile.append);
				if (problem) {
					lines.push({ text: problem, error: true });
					input = '';
					status = 1;
					return;
				}
			}
			let [name, ...args] = words;
			if (name === undefined) {
				input = '';
				status = 0;
				return;
			}
			// `sudo COMMAND` runs the command as the administrator
			let elevated = false;
			if (name === 'sudo' && args.length > 0 && !args.includes('--help')) {
				const option = args.find((arg) => arg.startsWith('-'));
				if (args[0]?.startsWith('-')) {
					lines.push({
						text: `sudo: the simulator only knows 'sudo COMMAND' (not the option ${option})`,
						error: true
					});
					input = '';
					status = 1;
					return;
				}
				elevated = true;
				[name, ...args] = args;
			}
			const command = name === undefined ? undefined : commandMap.get(name);
			let result: CommandResult;
			if (!command) {
				result = { stderr: `bash: ${name}: command not found\n`, status: 127 };
			} else if (!isAvailable(command)) {
				result = {
					stderr: `Command '${name}' not found, but can be installed with:\n\nsudo apt install ${command.package}\n`,
					status: 127
				};
			} else {
				result = runCommand(command, args, input, last && !toFile, elevated);
			}
			edit = result.edit ?? edit;
			status = result.status ?? 0;
			clear ||= result.clear ?? false;
			lines.push(...toLines(result.stderr ?? '', true));
			const stdout = result.stdout ?? '';
			if (toFile) {
				const problem = tryWrite(redirectTarget, stdout, true);
				if (problem) {
					lines.push({ text: problem, error: true });
					status = 1;
				}
				input = '';
			} else if (last) {
				lines.push(...toLines(stdout, false));
			} else {
				input = stdout;
			}
		});
		return { status, clear, edit };
	}

	// Writes to a file for `>` and `>>`. Returns an error message, or null if it worked.
	function tryWrite(target: string, text: string, append: boolean): string | null {
		try {
			writeFile(state.root, resolve(target), text, append);
			return null;
		} catch (error) {
			if (!(error instanceof FsError)) throw error;
			return `bash: ${target}: ${error.message}`;
		}
	}

	function run(typed: string): RunResult {
		const lines: OutputLine[] = [];
		let clear = false;
		let edit: EditRequest | undefined;
		const finish = (status: number): RunResult => {
			state.status = status;
			repairFolders();
			if (lines.length > MAX_OUTPUT_LINES) {
				lines.length = MAX_OUTPUT_LINES;
				lines.push({ text: '(the simulator cut the rest of the output)', error: true });
			}
			return { lines, clear, status, prompt: prompt(), ...(edit ? { edit } : {}) };
		};
		const fail = (message: string, status = 1) => {
			lines.push({ text: message, error: true });
			return finish(status);
		};

		if (typed.length > MAX_LINE_LENGTH) return fail('bash: that line is too long');
		if (typed.trim() === '') return finish(state.status);

		const expanded = expandHistory(typed, state.history);
		if ('missing' in expanded) return fail(`bash: ${expanded.missing}: event not found`);
		const line = expanded.line;
		if (line !== typed) lines.push({ text: line });

		// Like the real shell, remember it unless it is the same as the one before
		if (state.history[state.history.length - 1] !== line.trim()) {
			state.history.push(line.trim());
			if (state.history.length > MAX_HISTORY) state.history.shift();
		}

		let steps;
		try {
			steps = parse(tokenize(line, parseEnv()));
		} catch (error) {
			if (!(error instanceof ParseError)) throw error;
			return fail(`bash: ${error.message}`, 2);
		}

		let status = state.status;
		let previous: 'and' | 'seq' | null = null;
		for (const step of steps) {
			if (previous !== 'and' || status === 0) {
				const ran = runPipeline(step.pipeline, lines);
				status = ran.status;
				state.status = status;
				if (ran.clear) {
					clear = true;
					lines.length = 0;
				}
				repairFolders();
				if (ran.edit && step.next === null) {
					edit = ran.edit;
				} else if (ran.edit) {
					lines.push({
						text: 'bash: nano: the simulator can only open nano at the end of a line',
						error: true
					});
					status = 1;
					state.status = 1;
				}
			}
			previous = step.next;
		}
		return finish(status);
	}

	// Writes the file for the editor. Like nano, it ends a non-empty file with a new line.
	function saveFile(path: string, content: string): string | null {
		const text = content !== '' && !content.endsWith('\n') ? `${content}\n` : content;
		try {
			writeFile(state.root, path, text);
			return null;
		} catch (error) {
			if (!(error instanceof FsError)) throw error;
			return `Error writing ${path}: ${error.message}`;
		}
	}

	function complete(typed: string): Completion {
		const word = /\S*$/.exec(typed)?.[0] ?? '';
		const before = typed.slice(0, typed.length - word.length);
		const isCommand =
			before.trim() === '' || /[|;&]\s*$/.test(before) || /(^|[|;&]\s*)sudo\s+$/.test(before);

		let options: string[];
		let folder = '';
		if (isCommand && !word.includes('/')) {
			options = COMMANDS.filter(isAvailable)
				.map((c) => c.name)
				.filter((name) => name.startsWith(word));
		} else {
			const cut = word.lastIndexOf('/');
			folder = word.slice(0, cut + 1);
			const start = word.slice(cut + 1);
			const dir = getNode(state.root, resolve(folder === '' ? '.' : folder));
			options =
				dir?.type === 'dir'
					? Object.keys(dir.children)
							.filter(
								(name) => name.startsWith(start) && (start.startsWith('.') || !name.startsWith('.'))
							)
							.map((name) => (child(dir, name)?.type === 'dir' ? `${name}/` : name))
					: [];
		}
		options.sort();
		if (options.length === 0) return { line: typed, options: [] };

		const escape = (text: string) => text.replace(/([ '"\\$*?&|;<>()])/g, '\\$1');
		const start = word.slice(word.lastIndexOf('/') + 1);
		if (options.length === 1) {
			const only = options[0] ?? '';
			const tail = only.endsWith('/') ? '' : ' ';
			return { line: `${before}${folder}${escape(only)}${tail}`, options: [] };
		}
		let common = options[0] ?? '';
		for (const option of options) {
			while (!option.startsWith(common)) common = common.slice(0, -1);
		}
		const filled = common.length > start.length ? common : start;
		return { line: `${before}${folder}${escape(filled)}`, options };
	}

	return {
		run,
		complete,
		prompt,
		history: () => state.history,
		saveFile,
		getState: () => structuredClone(state)
	};
}
