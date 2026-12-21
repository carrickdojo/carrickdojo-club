// The shapes shared by the engine and the commands.
import type { DirNode } from './filesystem.ts';

// One line shown on the screen. Errors are marked so the screen can colour them.
export interface OutputLine {
	text: string;
	error?: boolean;
}

// Everything the simulator remembers. It is plain data, so it can be saved as JSON.
export interface TerminalState {
	root: DirNode;
	cwd: string;
	oldCwd: string;
	history: string[];
	// The packages `apt` has installed (see commands/admin.ts)
	installed: string[];
	// The exit status of the last command: 0 means it worked
	status: number;
}

// A request to open a file in the editor (`nano`). The screen shows the editor, and saves with
// `terminal.saveFile` when the ninja writes the file out.
export interface EditRequest {
	// The full path, and the name as it was typed
	path: string;
	name: string;
	content: string;
	// False for a new file, which exists only once it is saved
	exists: boolean;
}

// What a command gives back. Text normally ends with a newline, as in real Linux.
export interface CommandResult {
	stdout?: string;
	stderr?: string;
	status?: number;
	// Ask the screen to clear
	clear?: boolean;
	// Ask the screen to open the editor
	edit?: EditRequest;
}

export interface CommandContext {
	args: string[];
	// Text piped in from the command before, or null if nothing was piped
	stdin: string | null;
	// Is the output going straight to the screen (not into a pipe or a file)?
	tty: boolean;
	state: TerminalState;
	// The absolute path for something typed, from the current folder
	resolve: (path: string) => string;
	// Every command, for `help`
	commands: Command[];
	// Was the command run with `sudo`?
	elevated: boolean;
	// Puts the files and packages back as they were at the start
	resetFiles: () => void;
}

export interface Command {
	name: string;
	// One line saying what it does (shown by `help`)
	summary: string;
	// How to use it, such as `ls [OPTION]... [FILE]...` (shown by `--help`)
	usage: string;
	// The options it understands: the flag and what it does
	options?: [string, string][];
	// Leave `--help` to the command itself (real `echo --help` prints "--help")
	ownHelp?: boolean;
	// The package that brings this command. Until `apt install` has installed it, the command is not found.
	package?: string;
	run: (context: CommandContext) => CommandResult;
}
