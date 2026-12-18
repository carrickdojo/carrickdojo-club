// What the browser knows about motion: the member's settings (once the header has asked the site)
// and whether the browser asked for less. Anything that moves asks `motion.allowed('avatars')`
// and so on. The settings are in `src/lib/motion.ts`.
import {
	cleanMotion,
	DEFAULT_MOTION,
	motionAllowed,
	type Motion,
	type MotionAspect
} from '#lib/motion.ts';

class MotionState {
	settings = $state<Motion>({ ...DEFAULT_MOTION });
	reduced = $state(false);
	// True once the member's own settings have arrived. Until then nothing that moves should start,
	// so a member who turned motion off never sees it flash by.
	loaded = $state(false);
	private started = false;

	// Starts watching the browser's setting. Safe to call more than once.
	init(): void {
		if (typeof window === 'undefined' || this.started) return;
		this.started = true;
		const query = window.matchMedia('(prefers-reduced-motion: reduce)');
		this.reduced = query.matches;
		query.addEventListener('change', (event) => (this.reduced = event.matches));
	}

	set(value: unknown): void {
		this.init();
		this.settings = cleanMotion(value);
		this.loaded = true;
	}

	allowed(aspect: MotionAspect): boolean {
		return motionAllowed(this.settings[aspect], this.reduced);
	}
}

export const motion = new MotionState();
