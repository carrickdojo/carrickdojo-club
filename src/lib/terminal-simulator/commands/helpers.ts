// Small tools the commands share: reading options like `-la`, and wording for errors.
import { FsError } from '../filesystem.ts';
import type { CommandResult } from '../types.ts';

export interface ParsedArgs {
	// Single-letter options that were given, such as `a` and `l` for `-la`
	flags: Set<string>;
	// Options that take a value, such as `n` in `head -n 5`
	values: Record<string, string>;
	// Everything else: file names and so on
	operands: string[];
	// Set if an option was not understood. It is the message to show.
	error?: string;
}

// `letters` are the options with no value, `withValue` those that take one. With `numeric`, a bare
// number such as `-5` means the same as `-n 5` (as in `head -5`).
export function parseArgs(
	command: string,
	args: string[],
	spec: { letters?: string; withValue?: string; numeric?: boolean }
): ParsedArgs {
	const letters = spec.letters ?? '';
	const withValue = spec.withValue ?? '';
	const result: ParsedArgs = { flags: new Set(), values: {}, operands: [] };
	const bad = (what: string): ParsedArgs => ({
		...result,
		error: `${command}: ${what}\nTry '${command} --help' for more information.\n`
	});

	for (let i = 0; i < args.length; i += 1) {
		const arg = args[i] ?? '';
		if (arg === '--') {
			result.operands.push(...args.slice(i + 1));
			break;
		}
		if (arg.startsWith('--')) return bad(`unrecognized option '${arg}'`);
		if (arg.length < 2 || !arg.startsWith('-')) {
			result.operands.push(arg);
			continue;
		}
		if (spec.numeric && /^-\d+$/.test(arg)) {
			result.values.n = arg.slice(1);
			continue;
		}
		for (let j = 1; j < arg.length; j += 1) {
			const letter = arg[j] ?? '';
			if (letters.includes(letter)) {
				result.flags.add(letter);
			} else if (withValue.includes(letter)) {
				const rest = arg.slice(j + 1);
				const value = rest !== '' ? rest : args[i + 1];
				if (value === undefined) return bad(`option requires an argument -- '${letter}'`);
				if (rest === '') i += 1;
				result.values[letter] = value;
				break;
			} else {
				return bad(`invalid option -- '${letter}'`);
			}
		}
	}
	return result;
}

// Runs something that may fail with a file system error, and gives back that error (or null)
export function attempt(action: () => void): FsError | null {
	try {
		action();
		return null;
	} catch (error) {
		if (error instanceof FsError) return error;
		throw error;
	}
}

// Collects what a command printed and how it ended
export class Output {
	stdout = '';
	stderr = '';
	status = 0;

	out(text: string): void {
		this.stdout += `${text}\n`;
	}

	// An error message, and the command has failed
	fail(text: string, status = 1): void {
		this.stderr += `${text}\n`;
		this.status = status;
	}

	result(): CommandResult {
		return { stdout: this.stdout, stderr: this.stderr, status: this.status };
	}
}

// Text as a list of lines (a trailing newline does not make an extra empty line)
export function splitLines(text: string): string[] {
	if (text === '') return [];
	const lines = text.split('\n');
	if (lines[lines.length - 1] === '') lines.pop();
	return lines;
}
