// Remembers, in this browser only, which My stats celebrations have already been shown, so a topic or
// strand that was completed long ago does not burst and play a fanfare on every visit. It is a light
// convenience: if the browser will not store it, nothing is celebrated rather than celebrating every
// time. Nothing here goes to the server.
const KEY = 'stats:celebrated';

// True the first time it is asked about this id (for example "topic:modelling"), false after that
export function claimCelebration(id: string): boolean {
	try {
		const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		const ids = Array.isArray(stored)
			? stored.filter((item): item is string => typeof item === 'string')
			: [];
		if (ids.includes(id)) return false;
		localStorage.setItem(KEY, JSON.stringify([...ids, id]));
		return true;
	} catch {
		return false;
	}
}

// Forgets which celebrations were shown, so they can happen again (the account page's "Clear saved
// settings" does this)
export function forgetCelebrations(): void {
	try {
		localStorage.removeItem(KEY);
	} catch {
		// nothing to forget
	}
}
