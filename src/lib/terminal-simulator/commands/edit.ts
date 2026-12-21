// The text editor, `nano`. This only asks the screen to open the editor; the editor itself is
// TerminalEditor.svelte, and the file is saved through the engine's `saveFile`.
import { getNode } from '../filesystem.ts';
import type { Command } from '../types.ts';

export const nano: Command = {
	name: 'nano',
	package: 'nano',
	summary: 'Edit a text file',
	usage: 'nano FILE',
	options: [
		['Ctrl+O', 'save the file (write out)'],
		['Ctrl+X', 'leave nano']
	],
	run: ({ args, stdin, tty, resolve, state }) => {
		if (!tty || stdin !== null) {
			return {
				stderr: 'nano: the simulator can only open nano on its own, not in a pipe or a redirect\n',
				status: 1
			};
		}
		const option = args.find((arg) => arg.startsWith('-'));
		if (option)
			return { stderr: `nano: the simulator does not know the option '${option}'\n`, status: 1 };
		if (args.length === 0) {
			return { stderr: 'nano: give it a file name, for example: nano notes.txt\n', status: 1 };
		}
		if (args.length > 1)
			return { stderr: 'nano: the simulator opens one file at a time\n', status: 1 };

		const name = args[0] ?? '';
		const path = resolve(name);
		const node = getNode(state.root, path);
		if (node?.type === 'dir') return { stderr: `nano: ${name}: Is a directory\n`, status: 1 };
		return { edit: { path, name, content: node?.content ?? '', exists: node !== undefined } };
	}
};
