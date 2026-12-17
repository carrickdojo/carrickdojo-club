// What the rest of the site can ask the mascot to do, and whether the person wants it at all.
// The Stage reads this. The footer switch and the gallery page write to it.
const KEY = 'mascot';

class Mascot {
	// Switched off by the footer button. Kept in this browser only (local storage), like the theme.
	enabled = $state(true);
	// Set by `play()`. The Stage notices a new request (n changes) and runs it.
	request = $state<{ id?: string; n: number } | null>(null);

	// Reads the saved choice. Called once, when the site starts in the browser.
	init(): void {
		try {
			this.enabled = localStorage.getItem(KEY) !== 'off';
		} catch {
			// Storage is blocked: stay on
		}
	}

	setEnabled(value: boolean): void {
		this.enabled = value;
		try {
			if (value) localStorage.removeItem(KEY);
			else localStorage.setItem(KEY, 'off');
		} catch {
			// Storage is blocked: the switch still works until the page is reloaded
		}
	}

	// Asks Sionna to do a whole visit now: an entrance, an act and an exit. If `id` is given, that
	// act is used (as the entrance, the act or the exit, by its kind) and the rest are picked.
	play(id?: string): void {
		this.request = { id, n: Date.now() };
	}
}

export const mascot = new Mascot();
