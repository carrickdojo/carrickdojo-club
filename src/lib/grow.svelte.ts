// Makes a number grow from 0 to 1 (once) when its element first scrolls into view. My stats uses it
// for rings, bars, the numbers that count up and the pop of the outcome map. It is Motion animating a
// `$state` number that Svelte then draws, so the page never has Motion change the page itself.
//
// Nothing moves until the member's settings have arrived (a member who turned movement off never sees
// a flash of it), and if they have not arrived after a few seconds the final picture is shown. When
// the "My stats charts" setting says no, `amount` is simply 1 from the start. Only the decoration
// grows: every number is also written as text that is always correct.
import { loadMotion } from '#lib/animate.ts';
import { motion } from '#lib/motion.svelte.ts';

export type GrowOptions = {
	seconds?: number;
	// Seconds to wait first (a function, so a prop can be passed without Svelte warning)
	delay?: number | (() => number);
	// Called once, when the element has been seen and the growing has finished. `moved` is false if
	// nothing moved (the setting is off), so a celebration can choose what to do.
	done?: (moved: boolean) => void;
};

export class Grow {
	amount = $state(0);
	readonly seconds: number;
	#delay: number | (() => number);
	#done: ((moved: boolean) => void) | undefined;
	#seen = $state(false);
	#late = $state(false);
	#started = false;

	constructor(options: GrowOptions = {}) {
		this.seconds = options.seconds ?? 0.9;
		this.#delay = options.delay ?? 0;
		this.#done = options.done;
		$effect(() => {
			if (!(motion.loaded || this.#late) || this.#started) return;
			const moves = motion.allowed('stats');
			if (!moves) this.amount = 1;
			if (!this.#seen) return;
			this.#started = true;
			if (moves) void this.#run();
			else this.#done?.(false);
		});
	}

	async #run(): Promise<void> {
		const { animate } = await loadMotion();
		await animate(0, 1, {
			duration: this.seconds,
			delay: typeof this.#delay === 'function' ? this.#delay() : this.#delay,
			ease: 'easeOut',
			onUpdate: (value) => (this.amount = value)
		});
		this.amount = 1;
		this.#done?.(true);
	}

	// A Svelte action: `use:grow.watch` on the element that should start the growing when seen
	watch = (node: HTMLElement) => {
		let observer: IntersectionObserver | undefined;
		if (typeof IntersectionObserver === 'undefined') {
			this.#seen = true;
		} else {
			observer = new IntersectionObserver(
				(entries) => {
					if (!entries.some((entry) => entry.isIntersecting)) return;
					this.#seen = true;
					observer?.disconnect();
				},
				{ threshold: 0.25 }
			);
			observer.observe(node);
		}
		const timer = setTimeout(() => (this.#late = true), 3000);
		return {
			destroy: () => {
				observer?.disconnect();
				clearTimeout(timer);
			}
		};
	};
}
