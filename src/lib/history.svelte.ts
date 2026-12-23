// Undo and redo for a tool that keeps its whole state as text (the beat maker and Song Maker).
// Every state is kept as text. A change is added to the history when you pause for a moment, so
// dragging a knob or painting squares is one step to undo, not hundreds.
//
// Call `createHistory` while a component starts up (it uses `$effect`). `state` gives the state as
// text now, and `apply` puts a saved state back in place. `describe` (optional) says in words what
// changed between two states, for the history list; `entries` is that list and `jumpTo` goes to
// any step in it.

const HISTORY_MAX = 100;
const PAUSE_MS = 400;

export type HistoryEntry = { label: string; at: number };

export function createHistory(options: {
	state: () => string;
	apply: (text: string) => void;
	readonly: () => boolean;
	describe?: (before: string, after: string) => string;
}) {
	// Every state there has been, oldest first, and which one is showing now
	const states: string[] = [];
	const marks: HistoryEntry[] = [];
	let at = -1;
	let undoCount = $state(0);
	let redoCount = $state(0);
	let entries = $state<HistoryEntry[]>([]);
	let current = $state(0);
	let timer: ReturnType<typeof setTimeout> | undefined;

	function publish(): void {
		undoCount = Math.max(0, at);
		redoCount = Math.max(0, states.length - 1 - at);
		entries = marks.slice();
		current = at;
	}

	function commit(): void {
		clearTimeout(timer);
		if (at < 0) return;
		const now = options.state();
		if (now === states[at]) return;
		// A new change forgets the steps that could have been redone
		states.length = at + 1;
		marks.length = at + 1;
		states.push(now);
		marks.push({
			label: options.describe?.(states[at], now) ?? 'Change',
			at: Date.now()
		});
		if (states.length > HISTORY_MAX) {
			states.shift();
			marks.shift();
		}
		at = states.length - 1;
		publish();
	}

	$effect(() => {
		const now = options.state();
		if (at < 0) {
			states.push(now);
			marks.push({ label: 'Start', at: Date.now() });
			at = 0;
			publish();
			return;
		}
		if (now === states[at]) return;
		clearTimeout(timer);
		timer = setTimeout(commit, PAUSE_MS);
	});

	function go(target: number): void {
		if (options.readonly()) return;
		commit();
		if (target < 0 || target >= states.length || target === at) return;
		at = target;
		options.apply(states[at]);
		publish();
	}

	return {
		get undoCount() {
			return undoCount;
		},
		get redoCount() {
			return redoCount;
		},
		get entries() {
			return entries;
		},
		// The step showing now, as a number in `entries`
		get current() {
			return current;
		},
		undo: (): void => go(at - 1),
		redo: (): void => go(at + 1),
		jumpTo: go,
		// Call when the page is left, so no timer is left running
		stop: (): void => {
			clearTimeout(timer);
		}
	};
}
