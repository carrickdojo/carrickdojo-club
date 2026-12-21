// Checking whether a challenge has been done. A check looks at the simulator's state (the files, the
// folder you are in, and what you typed), so the challenges need no code in the engine.
import { getNode } from './filesystem.ts';
import type { TerminalState } from './types.ts';

export type Check =
	// You typed this command (as the first word of the line, or after a pipe, `;` or `&&`)
	| { type: 'ran'; command: string }
	// You are in this folder
	| { type: 'cwd'; path: string }
	// This folder exists
	| { type: 'dir'; path: string }
	// This file exists, and (if given) its text includes `contains`
	| { type: 'file'; path: string; contains?: string }
	// Nothing exists at this path
	| { type: 'missing'; path: string };

export function isDone(check: Check, state: TerminalState): boolean {
	switch (check.type) {
		case 'ran':
			return state.history.some((line) =>
				line.split(/[|;&]+/).some((part) => part.trim().split(/\s+/)[0] === check.command)
			);
		case 'cwd':
			return state.cwd === check.path;
		case 'dir':
			return getNode(state.root, check.path)?.type === 'dir';
		case 'file': {
			const node = getNode(state.root, check.path);
			if (node?.type !== 'file') return false;
			return check.contains === undefined || node.content.includes(check.contains);
		}
		case 'missing':
			return getNode(state.root, check.path) === undefined;
	}
}
