<script lang="ts">
	// One achievement as a collectable card in the grid. It deals in with the others, and on a computer
	// an earned card (every card, for a visitor, who sees what they could earn) leans towards the pointer
	// and a rarer one makes a shimmer sound. Clicking or tapping it, or pressing the button inside it,
	// asks the page to open it big (AchievementInspect). The look is AchievementFace. The movement is
	// Motion (downloaded on the first hover) and follows the member's "Achievement cards" setting, and the
	// sound follows their sound settings. It is all for show: the text carries the meaning. More tricks,
	// all on the same setting: cards further down the page turn over as they scroll into view; the cards
	// round the one being pointed at lean away from it (card-field.svelte.ts); and holding a card with
	// the mouse for a moment charges it up (it glows and trembles) and letting go sets off a burst, a
	// bigger one the longer it was held, with a spin if it was held to the full.
	import type { Achievement, Burster } from '#lib/achievements.ts';
	import { loadMotion, SPRING } from '#lib/animate.ts';
	import AchievementBurst from '#lib/components/AchievementBurst.svelte';
	import AchievementFace from '#lib/components/AchievementFace.svelte';
	import { field } from '#lib/card-field.svelte.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { findRarity } from '#lib/rarity.ts';
	import { sound } from '#lib/sound.svelte.ts';

	let {
		achievement,
		held,
		visitor = false,
		number,
		inspecting = false,
		onopen
	}: {
		achievement: Achievement;
		held: boolean;
		visitor?: boolean;
		number: number;
		// True while this card is open big, so the one in the grid is hidden (the big one flew from it)
		inspecting?: boolean;
		onopen: (source: HTMLElement) => void;
	} = $props();

	const rarity = $derived(findRarity(achievement.rarity));
	// Which cards have effects: earned ones, and all of them for a visitor
	const lively = $derived(held || visitor);
	// Movement is allowed by the member's setting. A member's settings arrive after the page loads, so
	// nothing moves until then (a visitor has none to wait for).
	const moving = $derived(motion.allowed('cards') && (motion.loaded || visitor));
	const fx = $derived(lively && moving);

	type Animate = Awaited<ReturnType<typeof loadMotion>>['animate'];
	let card: HTMLElement | undefined = $state();
	let flipper: HTMLElement | undefined = $state();
	let shaker: HTMLElement | undefined = $state();
	let burster: Burster | undefined = $state();
	let animate: Animate | undefined;

	async function enter(event: PointerEvent) {
		if (!lively || event.pointerType === 'touch') return;
		if (rarity.hoverSound) sound.play('cards', rarity.hoverSound, 0.8);
		if (!moving) return;
		animate ??= (await loadMotion()).animate;
		// The cards round this one lean away from its middle
		if (flipper) {
			const box = flipper.getBoundingClientRect();
			field.x = box.left + box.width / 2;
			field.y = box.top + box.height / 2;
			field.on = true;
		}
	}

	function move(event: PointerEvent) {
		if (!fx || !card || !animate || event.pointerType === 'touch') return;
		const box = card.getBoundingClientRect();
		const x = (event.clientX - box.left) / box.width;
		const y = (event.clientY - box.top) / box.height;
		card.style.setProperty('--mx', `${Math.round(x * 100)}%`);
		card.style.setProperty('--my', `${Math.round(y * 100)}%`);
		animate(card, { rotateY: (x - 0.5) * 22, rotateX: (0.5 - y) * 22, scale: 1.05 }, SPRING);
	}

	function leave() {
		field.on = false;
		cancelHold();
		if (!card || !animate) return;
		animate(card, { rotateX: 0, rotateY: 0, scale: 1 }, SPRING);
		card.style.setProperty('--mx', '50%');
		card.style.setProperty('--my', '50%');
	}

	// Leaning away: when another card is pointed at, this one slides a little way from it, less the
	// further off it is. Nothing is loaded until a card has been pointed at.
	const REACH = 320;
	const PUSH = 16;
	let pushed = false;
	$effect(() => {
		const { on, x: fieldX, y: fieldY } = field;
		if (!shaker || !flipper || !moving || (!on && !pushed)) return;
		let dx = 0;
		let dy = 0;
		if (on) {
			const box = flipper.getBoundingClientRect();
			const away = { x: box.left + box.width / 2 - fieldX, y: box.top + box.height / 2 - fieldY };
			const far = Math.hypot(away.x, away.y);
			if (far > 1 && far < REACH) {
				const strength = (1 - far / REACH) * PUSH;
				dx = (away.x / far) * strength;
				dy = (away.y / far) * strength;
			}
		}
		pushed = dx !== 0 || dy !== 0;
		const el = shaker;
		void loadMotion().then(({ animate: run }) => run(el, { x: dx, y: dy }, SPRING));
	});

	// Turning over on the way in: a card that starts below the screen is hidden, then turns face on as
	// it scrolls into view. Cards already on screen keep the dealing in.
	let late = $state(false);
	let arrived = $state(false);
	function scrollIn(node: HTMLElement) {
		if (!moving || node.getBoundingClientRect().top < innerHeight) return;
		late = true;
		const watcher = new IntersectionObserver((entries) => {
			if (!entries.some((entry) => entry.isIntersecting)) return;
			watcher.disconnect();
			arrived = true;
			void loadMotion().then(({ animate: run }) =>
				run(node, { rotateY: [90, 0], y: [50, 0], opacity: [0, 1] }, SPRING)
			);
		});
		watcher.observe(node);
		return { destroy: () => watcher.disconnect() };
	}

	// Holding: after a moment of holding the card it charges for about a second and a half. `charge` goes
	// from 0 to 1 and draws the glow and the trembling; letting go sets off a burst scaled by it.
	const HOLD_MS = 300;
	const FULL_SECONDS = 1.6;
	let charge = $state(0);
	let trembleX = $state(0);
	let trembleY = $state(0);
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	let charging: { stop: () => void } | undefined;
	// A hold that charged must not also open the card when the button is let go over it
	let charged = false;

	function hold(event: PointerEvent) {
		charged = false;
		if (!fx || !animate || event.pointerType !== 'mouse' || event.button !== 0) return;
		const run = animate;
		holdTimer = setTimeout(() => {
			charged = true;
			charging = run(0, 1, {
				duration: FULL_SECONDS,
				ease: 'easeIn',
				onUpdate: (value) => {
					charge = value;
					trembleX = (Math.random() - 0.5) * value * 7;
					trembleY = (Math.random() - 0.5) * value * 7;
				}
			});
		}, HOLD_MS);
	}

	function cancelHold() {
		clearTimeout(holdTimer);
		holdTimer = undefined;
		charging?.stop();
		charging = undefined;
		charge = 0;
		trembleX = 0;
		trembleY = 0;
	}

	// Letting go: a burst as big as the charge, with the card's pop sound and, if it was held to the
	// full, a spin
	function release() {
		const power = charge;
		const wasCharging = charging !== undefined;
		cancelHold();
		if (!wasCharging || power < 0.1) return;
		void burster?.fire(Math.round(rarity.burst * power * 1.2) + 4, 0.5 + power);
		sound.play('cards', rarity.popSound, 0.4 + power * 0.6);
		if (power >= 0.99 && card && animate) {
			void animate(card, { rotateY: [0, 360] }, { duration: 0.9, ease: 'easeInOut' });
		}
	}

	function open() {
		if (charged) {
			charged = false;
			return;
		}
		if (card) onopen(card);
	}
</script>

<!-- The wrappers only give the movement its depth and listen for the pointer. Opening is done by the
button inside the card, which also works from the keyboard. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={flipper}
	use:scrollIn
	class="[perspective:800px] {moving && !late ? 'deal' : ''} {inspecting ? 'invisible' : ''}"
	style="--i: {number % 12}"
	style:opacity={late && !arrived ? 0 : undefined}
	onpointerenter={enter}
	onpointermove={move}
	onpointerleave={leave}
	onpointerdown={hold}
	onpointerup={release}
	onpointercancel={cancelHold}
>
	<div bind:this={shaker} class="relative">
		<div class="[perspective:800px]" style:translate="{trembleX}px {trembleY}px">
			<AchievementFace bind:el={card} {achievement} {held} {visitor} {number} {fx}>
				<button
					type="button"
					aria-haspopup="dialog"
					aria-label="Look closer at {achievement.title}"
					onclick={open}
					class="absolute inset-0 [transform:translateZ(80px)] cursor-pointer rounded-xl focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary"
				></button>
			</AchievementFace>
		</div>
		{#if charge > 0}
			<!-- The charge: a glow that grows and a ring of light that spins -->
			<span
				class="pointer-events-none absolute inset-0 rounded-xl"
				style:opacity={0.3 + charge * 0.7}
				style:box-shadow="0 0 {charge * 50}px {charge * 14}px rgb(255 255 255 / 0.85)"
				aria-hidden="true"
			></span>
			<span
				class="pointer-events-none absolute -inset-2 animate-spin rounded-2xl border-4 border-dashed border-white"
				style:opacity={charge}
				aria-hidden="true"
			></span>
		{/if}
		<AchievementBurst bind:this={burster} gem={rarity.gem} />
	</div>
</div>

<style>
	/* Cards deal in one after another, the last overshooting a little */
	@media (prefers-reduced-motion: no-preference) {
		.deal {
			animation: deal 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both;
			animation-delay: calc(var(--i) * 55ms);
		}
	}

	@keyframes deal {
		from {
			opacity: 0;
			transform: translateY(40px) scale(0.85) rotate(-4deg);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
</style>
