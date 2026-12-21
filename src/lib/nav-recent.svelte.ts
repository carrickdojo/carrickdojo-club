// The pages a member has used lately, for the sidebar's Recent row. It is kept in this browser only
// (`localStorage`), never on the server, and holds only the IDs of sidebar items (see nav.ts), so it
// says nothing about who the member is. If the browser will not store it, the row just stays empty.
import { addRecent, cleanRecent } from '#lib/nav.ts';

export const RECENT_KEY = 'nav:recent';

class RecentState {
	ids = $state<string[]>([]);

	// Reads what this browser saved. Call it in the browser only (not while the page is built).
	load(): void {
		try {
			this.ids = cleanRecent(JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'));
		} catch {
			this.ids = [];
		}
	}

	visit(id: string): void {
		this.ids = addRecent(this.ids, id);
		try {
			localStorage.setItem(RECENT_KEY, JSON.stringify(this.ids));
		} catch {
			// not stored: the row only lasts until the page is closed
		}
	}

	clear(): void {
		this.ids = [];
		try {
			localStorage.removeItem(RECENT_KEY);
		} catch {
			// nothing to forget
		}
	}
}

export const recent = new RecentState();
