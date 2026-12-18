// Whether the browser window is full screen, and a way to switch it. The footer button and the
// tools share this, so they always agree. It uses the browser's own full screen (the Fullscreen
// API), which the browser lets you leave with Esc or F11 at any time.
class Fullscreen {
	// Can this browser do full screen? (Not an iPhone, for example.)
	supported = $state(false);
	// Is the window full screen right now?
	on = $state(false);
	private started = false;

	// Starts listening. Safe to call more than once, from any component, in the browser only.
	init(): void {
		if (this.started) return;
		this.started = true;
		this.supported = document.fullscreenEnabled;
		const update = (): void => {
			this.on = document.fullscreenElement !== null;
		};
		update();
		// The browser tells us whenever full screen starts or stops, including when Esc is pressed
		document.addEventListener('fullscreenchange', update);
	}

	toggle(): void {
		const change = this.on
			? document.exitFullscreen()
			: document.documentElement.requestFullscreen();
		// The browser may say no (for example if it is not allowed here). Nothing to do then.
		change.catch(() => {});
	}
}

export const fullscreen = new Fullscreen();
