// Making, reading, copying, moving and removing files and folders:
// mkdir, touch, echo, cat, cp, mv, rm
import {
	FsError,
	baseName,
	copyNode,
	getNode,
	makeDir,
	moveNode,
	readFile,
	removeNode,
	touchFile
} from '../filesystem.ts';
import type { Command, CommandContext } from '../types.ts';
import { Output, attempt, parseArgs } from './helpers.ts';

const missingOperand = (name: string, what = 'operand') =>
	`${name}: missing ${what}\nTry '${name} --help' for more information.\n`;

export const mkdir: Command = {
	name: 'mkdir',
	summary: 'Make a new folder',
	usage: 'mkdir [OPTION]... DIRECTORY...',
	options: [['-p', 'make the folders on the way too, and no error if it already exists']],
	run: ({ args, state, resolve }) => {
		const parsed = parseArgs('mkdir', args, { letters: 'p' });
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		if (parsed.operands.length === 0) return { stderr: missingOperand('mkdir'), status: 1 };
		const out = new Output();
		for (const operand of parsed.operands) {
			const error = attempt(() => makeDir(state.root, resolve(operand), parsed.flags.has('p')));
			if (error) out.fail(`mkdir: cannot create directory '${operand}': ${error.message}`);
		}
		return out.result();
	}
};

export const touch: Command = {
	name: 'touch',
	summary: 'Make a new empty file',
	usage: 'touch FILE...',
	run: ({ args, state, resolve }) => {
		const parsed = parseArgs('touch', args, {});
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		if (parsed.operands.length === 0)
			return { stderr: missingOperand('touch', 'file operand'), status: 1 };
		const out = new Output();
		for (const operand of parsed.operands) {
			const error = attempt(() => touchFile(state.root, resolve(operand)));
			if (error) out.fail(`touch: cannot touch '${operand}': ${error.message}`);
		}
		return out.result();
	}
};

export const echo: Command = {
	name: 'echo',
	summary: 'Print words on the screen',
	usage: 'echo [-n] [TEXT]...',
	ownHelp: true,
	run: ({ args }) => {
		let rest = args;
		let newline = true;
		while (rest[0] === '-n') {
			newline = false;
			rest = rest.slice(1);
		}
		return { stdout: rest.join(' ') + (newline ? '\n' : '') };
	}
};

export const cat: Command = {
	name: 'cat',
	summary: 'Show what is in a file',
	usage: 'cat [FILE]...',
	run: ({ args, stdin, state, resolve }) => {
		const parsed = parseArgs('cat', args, {});
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		if (parsed.operands.length === 0) {
			if (stdin !== null) return { stdout: stdin };
			return {
				stderr: 'cat: the simulator cannot wait for typing, so give cat a file name\n',
				status: 1
			};
		}
		const out = new Output();
		for (const operand of parsed.operands) {
			if (operand === '-' && stdin !== null) {
				out.stdout += stdin;
				continue;
			}
			try {
				out.stdout += readFile(state.root, resolve(operand));
			} catch (error) {
				if (!(error instanceof FsError)) throw error;
				out.fail(`cat: ${operand}: ${error.message}`);
			}
		}
		return out.result();
	}
};

// Where `cp` and `mv` put each source: inside the destination if that is a folder, otherwise at it
function placements(
	name: string,
	sources: string[],
	destination: string,
	{ state, resolve }: CommandContext
): { source: string; target: string; into: boolean }[] | string {
	const destAbs = resolve(destination);
	const dest = getNode(state.root, destAbs);
	const into = dest?.type === 'dir';
	if (sources.length > 1 && !into) return `${name}: target '${destination}' is not a directory\n`;
	return sources.map((source) => {
		const base = baseName(resolve(source));
		const target = into ? resolve(`${destination}/${base}`) : destAbs;
		return { source, target, into };
	});
}

export const cp: Command = {
	name: 'cp',
	summary: 'Copy a file or folder',
	usage: 'cp [-r] SOURCE... DESTINATION',
	options: [['-r', 'copy folders and everything in them']],
	run: (context) => {
		const { args, state, resolve } = context;
		const parsed = parseArgs('cp', args, { letters: 'rR' });
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		const recursive = parsed.flags.has('r') || parsed.flags.has('R');
		const operands = parsed.operands;
		if (operands.length === 0) return { stderr: missingOperand('cp', 'file operand'), status: 1 };
		if (operands.length === 1) {
			return {
				stderr: `cp: missing destination file operand after '${operands[0]}'\nTry 'cp --help' for more information.\n`,
				status: 1
			};
		}
		const destination = operands[operands.length - 1] ?? '';
		const sources = operands.slice(0, -1);
		const plan = placements('cp', sources, destination, context);
		if (typeof plan === 'string') return { stderr: plan, status: 1 };

		const out = new Output();
		for (const { source, target } of plan) {
			const from = resolve(source);
			const node = getNode(state.root, from);
			if (!node) {
				out.fail(`cp: cannot stat '${source}': No such file or directory`);
			} else if (node.type === 'dir' && !recursive) {
				out.fail(`cp: -r not specified; omitting directory '${source}'`);
			} else if (from === target) {
				out.fail(`cp: '${source}' and '${source}' are the same file`);
			} else {
				const error = attempt(() => copyNode(state.root, from, target));
				if (!error) continue;
				if (error.code === 'EINVAL') {
					out.fail(`cp: cannot copy a directory, '${source}', into itself, '${destination}'`);
				} else if (error.code === 'ENOTDIR') {
					out.fail(
						`cp: cannot overwrite non-directory '${destination}' with directory '${source}'`
					);
				} else {
					const kind = node.type === 'dir' ? 'directory' : 'regular file';
					out.fail(`cp: cannot create ${kind} '${destination}': ${error.message}`);
				}
			}
		}
		return out.result();
	}
};

export const mv: Command = {
	name: 'mv',
	summary: 'Move a file or folder, or give it a new name',
	usage: 'mv SOURCE... DESTINATION',
	run: (context) => {
		const { args, state, resolve } = context;
		const parsed = parseArgs('mv', args, {});
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		const operands = parsed.operands;
		if (operands.length === 0) return { stderr: missingOperand('mv', 'file operand'), status: 1 };
		if (operands.length === 1) {
			return {
				stderr: `mv: missing destination file operand after '${operands[0]}'\nTry 'mv --help' for more information.\n`,
				status: 1
			};
		}
		const destination = operands[operands.length - 1] ?? '';
		const sources = operands.slice(0, -1);
		const plan = placements('mv', sources, destination, context);
		if (typeof plan === 'string') return { stderr: plan, status: 1 };

		const out = new Output();
		for (const { source, target } of plan) {
			const from = resolve(source);
			if (!getNode(state.root, from)) {
				out.fail(`mv: cannot stat '${source}': No such file or directory`);
			} else if (from === target) {
				out.fail(`mv: '${source}' and '${source}' are the same file`);
			} else {
				const error = attempt(() => moveNode(state.root, from, target));
				if (!error) continue;
				if (error.code === 'EINVAL') {
					out.fail(`mv: cannot move '${source}' to a subdirectory of itself, '${destination}'`);
				} else if (error.code === 'ENOTDIR') {
					out.fail(
						`mv: cannot overwrite non-directory '${destination}' with directory '${source}'`
					);
				} else {
					out.fail(`mv: cannot move '${source}' to '${destination}': ${error.message}`);
				}
			}
		}
		return out.result();
	}
};

export const rm: Command = {
	name: 'rm',
	summary: 'Remove files or folders for good (there is no recycle bin)',
	usage: 'rm [OPTION]... FILE...',
	options: [
		['-r', 'remove folders and everything in them'],
		['-f', 'no error if a file is missing']
	],
	run: ({ args, state, resolve }) => {
		const parsed = parseArgs('rm', args, { letters: 'rRf' });
		if (parsed.error) return { stderr: parsed.error, status: 1 };
		const recursive = parsed.flags.has('r') || parsed.flags.has('R');
		const force = parsed.flags.has('f');
		if (parsed.operands.length === 0) {
			return force ? {} : { stderr: missingOperand('rm'), status: 1 };
		}
		const out = new Output();
		for (const operand of parsed.operands) {
			const abs = resolve(operand);
			const last = operand.replace(/\/+$/, '').split('/').pop();
			if (last === '.' || last === '..') {
				out.fail(`rm: refusing to remove '.' or '..' directory: skipping '${operand}'`);
			} else if (abs === '/') {
				out.fail("rm: it is dangerous to operate recursively on '/'");
				out.fail('rm: use --no-preserve-root to override this failsafe');
			} else if (!getNode(state.root, abs)) {
				if (!force) out.fail(`rm: cannot remove '${operand}': No such file or directory`);
			} else {
				const error = attempt(() => removeNode(state.root, abs, recursive));
				if (error) out.fail(`rm: cannot remove '${operand}': ${error.message}`);
			}
		}
		return out.result();
	}
};
