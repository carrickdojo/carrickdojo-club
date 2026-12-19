// Typing practice's notes kept in the browser itself (localStorage): the display settings, and a
// run that is still going, so a reload doesn't lose it. Nothing here ever goes to the server unless
// the member chooses Save at the end of a lesson. Browser code only.
//
// Storage can be missing or full (a private window, or a browser setting), and it can hold
// anything, so every read checks what it finds and every call is wrapped in try/catch: if it fails,
// typing still works, it just isn't remembered.
import {
	cleanRun,
	cleanSettings,
	DEFAULT_SETTINGS,
	type Run,
	type TypingSettings
} from '#lib/typing.ts';

const SETTINGS_KEY = 'typing:settings';
const RUN_KEY = 'typing:run';

// The saved display settings, or the defaults
export function loadSettings(): TypingSettings {
	try {
		const text = localStorage.getItem(SETTINGS_KEY);
		return text ? cleanSettings(JSON.parse(text)) : { ...DEFAULT_SETTINGS };
	} catch {
		return { ...DEFAULT_SETTINGS };
	}
}

// Remembers the display settings
export function saveSettings(settings: TypingSettings): void {
	try {
		localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
	} catch {
		// Not remembered, and that is fine
	}
}

// The run that was in progress, or undefined if there is none or it can't be used
export function loadRun(): Run | undefined {
	try {
		const text = localStorage.getItem(RUN_KEY);
		return text ? cleanRun(JSON.parse(text)) : undefined;
	} catch {
		return undefined;
	}
}

// Remembers the run in progress
export function saveRun(run: Run): void {
	try {
		localStorage.setItem(RUN_KEY, JSON.stringify(run));
	} catch {
		// Not remembered, and that is fine
	}
}

// Forgets the run in progress (it was saved, or thrown away)
export function clearRun(): void {
	try {
		localStorage.removeItem(RUN_KEY);
	} catch {
		// Nothing to do
	}
}
