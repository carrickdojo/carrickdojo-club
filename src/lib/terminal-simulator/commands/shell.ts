// The shell's own commands: clear, help, history, reset
import type { Command } from '../types.ts';
import { Output } from './helpers.ts';

export const clear: Command = {
	name: 'clear',
	summary: 'Clear the screen',
	usage: 'clear',
	run: () => ({ clear: true })
};

export const help: Command = {
	name: 'help',
	summary: 'List the commands you can use',
	usage: 'help',
	run: ({ commands }) => {
		const out = new Output();
		out.out('Commands you can use:');
		const width = Math.max(...commands.map((c) => c.name.length));
		for (const command of commands) out.out(`  ${command.name.padEnd(width)}  ${command.summary}`);
		out.out('');
		out.out('Type a command, then --help, to see how it works. For example: ls --help');
		out.out('Press Tab to finish a name, and the up arrow to bring back an earlier command.');
		out.out('This is a simulator: nothing you type here affects your computer.');
		return out.result();
	}
};

export const history: Command = {
	name: 'history',
	summary: 'Show the commands you typed before',
	usage: 'history [NUMBER | -c]',
	options: [
		['NUMBER', 'show only the last few'],
		['-c', 'clear the history']
	],
	run: ({ args, state }) => {
		if (args[0] === '-c') {
			state.history = [];
			return {};
		}
		let from = 0;
		if (args[0] !== undefined) {
			if (!/^\d+$/.test(args[0])) {
				return { stderr: `bash: history: ${args[0]}: numeric argument required\n`, status: 1 };
			}
			from = Math.max(0, state.history.length - Number(args[0]));
		}
		const out = new Output();
		state.history.forEach((line, index) => {
			if (index >= from) out.out(`${String(index + 1).padStart(5)}  ${line}`);
		});
		return out.result();
	}
};

export const reset: Command = {
	name: 'reset',
	summary: 'Put the practice files back as they were at the start',
	usage: 'reset',
	run: ({ resetFiles }) => {
		resetFiles();
		return { stdout: 'The practice files are back as they were at the start.\n' };
	}
};
