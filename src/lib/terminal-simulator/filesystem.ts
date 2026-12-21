// The simulator's file system: folders and files held in memory, as plain data. It never touches
// a real file, so nothing a ninja types can affect their computer. Everything here is plain
// functions on a tree (no browser code), so it is easy to test and to save as JSON.
//
// Paths are strings. An "absolute" path starts with `/` and has no `.` or `..` in it. `resolvePath`
// turns whatever a ninja typed (`~`, `..`, `notes.txt`) into an absolute path.

export interface FileNode {
	type: 'file';
	content: string;
}

export interface DirNode {
	type: 'dir';
	// Names mapped to what is inside. Always look names up with `child`, never with `[]` (a file called
	// `constructor` would otherwise find JavaScript's own property of that name).
	children: Record<string, FsNode>;
}

export type FsNode = FileNode | DirNode;

// The user's home folder, and the limits that keep a tab from filling up with data
export const HOME = '/home/ninja';
export const MAX_NODES = 300;
export const MAX_FILE_SIZE = 20000;
export const MAX_NAME_LENGTH = 100;

// Codes borrowed from real systems, each with the wording that Linux uses for it
export type FsErrorCode =
	'ENOENT' | 'EEXIST' | 'ENOTDIR' | 'EISDIR' | 'ENOTEMPTY' | 'EINVAL' | 'ENOSPC';

const MESSAGES: Record<FsErrorCode, string> = {
	ENOENT: 'No such file or directory',
	EEXIST: 'File exists',
	ENOTDIR: 'Not a directory',
	EISDIR: 'Is a directory',
	ENOTEMPTY: 'Directory not empty',
	EINVAL: 'Invalid argument',
	ENOSPC: 'No space left on device'
};

export class FsError extends Error {
	code: FsErrorCode;

	constructor(code: FsErrorCode) {
		super(MESSAGES[code]);
		this.code = code;
	}
}

// What is called `name` inside `dir`, if anything
export function child(dir: DirNode, name: string): FsNode | undefined {
	return Object.hasOwn(dir.children, name) ? dir.children[name] : undefined;
}

// The absolute path for something a ninja typed. `~` means the home folder; relative paths start
// from `cwd` (the folder they are in); `..` above the top stays at the top, as in real Linux.
export function resolvePath(cwd: string, path: string): string {
	let full = path;
	if (path === '~' || path.startsWith('~/')) full = HOME + path.slice(1);
	if (!full.startsWith('/')) full = `${cwd}/${full}`;
	const parts: string[] = [];
	for (const part of full.split('/')) {
		if (part === '' || part === '.') continue;
		if (part === '..') parts.pop();
		else parts.push(part);
	}
	return `/${parts.join('/')}`;
}

// The last part of an absolute path (`/home/ninja/a.txt` gives `a.txt`; the top gives '')
export function baseName(abs: string): string {
	return abs.slice(abs.lastIndexOf('/') + 1);
}

// The folder an absolute path is in (`/home/ninja/a.txt` gives `/home/ninja`)
export function parentPath(abs: string): string {
	const cut = abs.lastIndexOf('/');
	return cut <= 0 ? '/' : abs.slice(0, cut);
}

// The thing at an absolute path, or undefined if there is nothing there
export function getNode(root: DirNode, abs: string): FsNode | undefined {
	let node: FsNode = root;
	for (const part of abs.split('/')) {
		if (part === '') continue;
		if (node.type !== 'dir') return undefined;
		const next = child(node, part);
		if (!next) return undefined;
		node = next;
	}
	return node;
}

// A name a new file or folder may have
function checkName(name: string): void {
	const bad =
		name === '' ||
		name === '.' ||
		name === '..' ||
		name === '__proto__' ||
		name.includes('/') ||
		name.includes('\0');
	if (bad) throw new FsError('EINVAL');
	if (name.length > MAX_NAME_LENGTH) throw new FsError('ENOSPC');
}

// How many files and folders there are, not counting the top
export function countNodes(root: DirNode): number {
	let total = 0;
	for (const node of Object.values(root.children)) {
		total += 1 + (node.type === 'dir' ? countNodes(node) : 0);
	}
	return total;
}

// The folder that `abs` would go in: it must exist and be a folder
function parentDir(root: DirNode, abs: string): DirNode {
	const parent = getNode(root, parentPath(abs));
	if (!parent) throw new FsError('ENOENT');
	if (parent.type !== 'dir') throw new FsError('ENOTDIR');
	return parent;
}

function checkRoom(root: DirNode, extra: number): void {
	if (countNodes(root) + extra > MAX_NODES) throw new FsError('ENOSPC');
}

export function readFile(root: DirNode, abs: string): string {
	const node = getNode(root, abs);
	if (!node) throw new FsError('ENOENT');
	if (node.type === 'dir') throw new FsError('EISDIR');
	return node.content;
}

// The names in a folder, in order
export function listDir(root: DirNode, abs: string): string[] {
	const node = getNode(root, abs);
	if (!node) throw new FsError('ENOENT');
	if (node.type !== 'dir') throw new FsError('ENOTDIR');
	return Object.keys(node.children).sort();
}

// Makes a folder. With `parents`, missing folders on the way are made too, and a folder that is
// already there is fine (like `mkdir -p`).
export function makeDir(root: DirNode, abs: string, parents = false): void {
	const existing = getNode(root, abs);
	if (existing) {
		if (parents && existing.type === 'dir') return;
		throw new FsError('EEXIST');
	}
	const parentAbs = parentPath(abs);
	if (!getNode(root, parentAbs)) {
		if (!parents) throw new FsError('ENOENT');
		makeDir(root, parentAbs, true);
	}
	const parent = parentDir(root, abs);
	const name = baseName(abs);
	checkName(name);
	checkRoom(root, 1);
	parent.children[name] = { type: 'dir', children: {} };
}

// Writes a file, making it if needed. With `append`, the text goes on the end.
export function writeFile(root: DirNode, abs: string, content: string, append = false): void {
	const parent = parentDir(root, abs);
	const name = baseName(abs);
	const existing = child(parent, name);
	if (existing?.type === 'dir') throw new FsError('EISDIR');
	const text = append && existing ? existing.content + content : content;
	if (text.length > MAX_FILE_SIZE) throw new FsError('ENOSPC');
	if (existing) {
		existing.content = text;
		return;
	}
	checkName(name);
	checkRoom(root, 1);
	parent.children[name] = { type: 'file', content: text };
}

// Makes an empty file, or does nothing if it is already there (like `touch`)
export function touchFile(root: DirNode, abs: string): void {
	if (getNode(root, abs)) return;
	writeFile(root, abs, '');
}

// Removes a file or folder. A folder needs `recursive`, and the top itself can never go.
export function removeNode(root: DirNode, abs: string, recursive = false): void {
	if (abs === '/') throw new FsError('EINVAL');
	const node = getNode(root, abs);
	if (!node) throw new FsError('ENOENT');
	if (node.type === 'dir' && !recursive) throw new FsError('EISDIR');
	const parent = parentDir(root, abs);
	delete parent.children[baseName(abs)];
}

// Is `inner` the same as `outer`, or inside it?
function isInside(outer: string, inner: string): boolean {
	return inner === outer || inner.startsWith(outer === '/' ? '/' : `${outer}/`);
}

// Copies `from` to the path `to`, which must not be a folder that is already there (the commands
// work that out first). A file may replace a file. Folders are copied with everything in them.
export function copyNode(root: DirNode, from: string, to: string): void {
	const source = getNode(root, from);
	if (!source) throw new FsError('ENOENT');
	if (source.type === 'dir' && isInside(from, to)) throw new FsError('EINVAL');
	const parent = parentDir(root, to);
	const name = baseName(to);
	const existing = child(parent, name);
	if (existing?.type === 'dir') throw new FsError('EISDIR');
	if (existing && source.type === 'dir') throw new FsError('ENOTDIR');
	const copy = structuredClone(source);
	if (existing && copy.type === 'file') {
		if (copy.content.length > MAX_FILE_SIZE) throw new FsError('ENOSPC');
		existing.content = copy.content;
		return;
	}
	checkName(name);
	checkRoom(root, 1 + (copy.type === 'dir' ? countNodes(copy) : 0));
	parent.children[name] = copy;
}

// Moves or renames `from` to the path `to`, with the same rules as `copyNode`
export function moveNode(root: DirNode, from: string, to: string): void {
	if (from === '/') throw new FsError('EINVAL');
	const source = getNode(root, from);
	if (!source) throw new FsError('ENOENT');
	if (source.type === 'dir' && isInside(from, to)) throw new FsError('EINVAL');
	const parent = parentDir(root, to);
	const name = baseName(to);
	const existing = child(parent, name);
	if (existing?.type === 'dir') throw new FsError('EISDIR');
	if (existing && source.type === 'dir') throw new FsError('ENOTDIR');
	checkName(name);
	parent.children[name] = source;
	delete parentDir(root, from).children[baseName(from)];
}

// Everything at or below `abs`, as absolute paths, in order (a folder comes before its contents)
export function walk(root: DirNode, abs: string): string[] {
	const node = getNode(root, abs);
	if (!node) return [];
	const found = [abs];
	if (node.type === 'dir') {
		for (const name of Object.keys(node.children).sort()) {
			found.push(...walk(root, abs === '/' ? `/${name}` : `${abs}/${name}`));
		}
	}
	return found;
}

// A new file system with a few things in it to look at
export function createStarterFs(): DirNode {
	const file = (content: string): FileNode => ({ type: 'file', content });
	const dir = (children: Record<string, FsNode> = {}): DirNode => ({ type: 'dir', children });
	return dir({
		home: dir({
			ninja: dir({
				Desktop: dir(),
				Documents: dir({
					'todo.txt': file('1. Learn Linux\n2. Try the terminal\n3. Have fun\n'),
					school: dir({ 'maths.txt': file('2 + 2 = 4\n') })
				}),
				Downloads: dir(),
				Pictures: dir(),
				'notes.txt': file('Hello from CarrickDojo!\nLinux is fun.\nThe terminal is powerful.\n')
			})
		}),
		tmp: dir()
	});
}
