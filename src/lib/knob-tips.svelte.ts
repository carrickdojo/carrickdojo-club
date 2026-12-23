// Whether the little explanations on the knobs are shown. It is a choice for this browser only (it is
// kept in localStorage, nothing is sent to the site), and it is on until a member turns it off. The
// beat maker and the sound effect maker share it.
const KEY = 'club-knob-tips';

class KnobTips {
	on = $state(true);
	private started = false;

	// Reads the saved choice. Safe to call more than once; it does nothing on the server.
	init(): void {
		if (typeof window === 'undefined' || this.started) return;
		this.started = true;
		// Some browsers refuse to give pages storage, so a failure just means "keep the default"
		try {
			if (localStorage.getItem(KEY) === 'off') this.on = false;
		} catch {
			/* keep the default */
		}
	}

	set(on: boolean): void {
		this.on = on;
		try {
			localStorage.setItem(KEY, on ? 'on' : 'off');
		} catch {
			/* the choice lasts until the page is closed */
		}
	}
}

export const knobTips = new KnobTips();
