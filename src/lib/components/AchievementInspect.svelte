<script lang="ts">
	// A card opened big, on top of the page. It flies out of its place in the grid, and can be dragged
	// round: let go and it keeps turning with a spring, then settles face up or face down (the back says
	// what it is for and when it was earned). Tapping flips it. A rare, epic or legendary card arrives with
	// a burst, and epic and legendary ones add a spin, a shake and slowly turning rays of light. It is a
	// native <dialog>, so the keyboard works (Esc closes it, Tab stays inside) and focus goes back to the
	// card. Opened as a reveal (a new achievement), the card drops in face down, wobbles, flips over with
	// a fanfare for its rarity and bursts; "Celebrate again" replays that on a card you have. A member can
	// also pin a card they have to their profile (the page gives `onpin`). The movement is Motion and
	// follows the member's "Achievement cards" setting; with it off the card opens still and tapping just
	// flips it. The sounds follow the sound settings.
	import { untrack } from 'svelte';
	import { CATEGORIES } from '#lib/achievements.ts';
	import type { Burster, InspectTarget } from '#lib/achievements.ts';
	import { loadMotion } from '#lib/animate.ts';
	import AchievementBurst from '#lib/components/AchievementBurst.svelte';
	import AchievementFace from '#lib/components/AchievementFace.svelte';
	import { motion } from '#lib/motion.svelte.ts';
	import { findRarity } from '#lib/rarity.ts';
	import { sound } from '#lib/sound.svelte.ts';

	let {
		target,
		visitor = false,
		pinned = false,
		onpin,
		onclose
	}: {
		target: InspectTarget | undefined;
		visitor?: boolean;
		// Whether this card is pinned now, and how to pin or unpin it: gives back what went wrong, if
		// anything. Without `onpin` there is no pin button.
		pinned?: boolean;
		onpin?: (pin: boolean) => Promise<string | undefined>;
		onclose: () => void;
	} = $props();

	let pinProblem = $state('');
	let pinning = $state(false);
	$effect(() => {
		if (target) pinProblem = '';
	});

	async function togglePin() {
		if (!onpin || pinning) return;
		pinning = true;
		pinProblem = (await onpin(!pinned)) ?? '';
		pinning = false;
	}

	const rarity = $derived(findRarity(target?.achievement.rarity));
	const category = $derived(CATEGORIES.find((entry) => entry.id === target?.achievement.category));
	const lively = $derived(target !== undefined && (target.held || visitor));
	const moving = $derived(motion.allowed('cards') && (motion.loaded || visitor));
	const grand = $derived(rarity.id === 'epic' || rarity.id === 'legendary');
	const earned = $derived(
		target?.awardedAt
			? new Date(target.awardedAt).toLocaleDateString('en-IE', {
					day: 'numeric',
					month: 'long',
					year: 'numeric'
				})
			: undefined
	);

	type Animate = Awaited<ReturnType<typeof loadMotion>>['animate'];
	let animate: Animate | undefined;
	let dialog: HTMLDialogElement | undefined = $state();
	let stage: HTMLElement | undefined = $state();
	let flip: HTMLElement | undefined = $state();
	let rays: HTMLElement | undefined = $state();
	// Hidden until the card is placed over the one it flew from, so it never shows in the wrong place
	let ready = $state(false);
	let raysOn = $state(false);
	let closing = false;
	let celebrating = false;
	// False while a card being revealed still shows its mystery back
	let revealed = $state(true);

	// How far the card is turned (0 is face up, 180 is face down) and tipped, in degrees
	let angle = $state(0);
	let tilt = $state(0);
	let turning: { stop: () => void } | undefined;
	const showingBack = $derived(Math.abs((((angle % 360) + 360) % 360) - 180) < 90);

	let burster: Burster | undefined = $state();

	// Turns the card to `to` degrees with a spring, carrying on at `velocity` (degrees a second) from
	// wherever it is. Without Motion it just jumps there.
	function settle(to: number, velocity = 0) {
		turning?.stop();
		if (!animate) {
			angle = to;
			return;
		}
		turning = animate(angle, to, {
			type: 'spring',
			stiffness: 70,
			damping: 9,
			velocity,
			onUpdate: (value) => (angle = value)
		});
	}

	const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

	// The burst, and for epic and legendary cards a shake and slowly turning rays of light
	async function finale() {
		void burster?.fire(rarity.burst, 1.6);
		if (!grand || !animate || !flip) return;
		void animate(flip, { x: [0, -8, 8, -5, 5, 0] }, { duration: 0.4 });
		raysOn = true;
		await Promise.resolve();
		if (rays) {
			void animate(rays, { opacity: [0, 1], scale: [0.5, 1] }, { duration: 0.9 });
			void animate(rays, { rotate: 360 }, { duration: 40, repeat: Infinity, ease: 'linear' });
		}
	}

	// The reveal: the card turns face down, wobbles for longer the rarer it is, then flips over with its
	// fanfare and a burst. Without movement, just the fanfare.
	async function celebrate() {
		if (!target || celebrating) return;
		celebrating = true;
		raysOn = false;
		if (!moving || !animate || !flip) {
			revealed = true;
			sound.play('fanfare', rarity.fanfare);
			celebrating = false;
			return;
		}
		revealed = false;
		const back = Math.round((angle - 180) / 360) * 360 + 180;
		turning?.stop();
		await animate(angle, back, { duration: 0.35, onUpdate: (value) => (angle = value) });
		const rank = ['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(rarity.id);
		await animate(
			flip,
			{ rotate: [0, -3, 3, -4, 4, -6, 6, -8, 8, 0] },
			{ duration: 0.8 + rank * 0.25 }
		);
		sound.play('fanfare', rarity.fanfare);
		settle(back + 180);
		await wait(300);
		revealed = true;
		await wait(150);
		await finale();
		celebrating = false;
	}

	function level() {
		if (!animate) {
			tilt = 0;
			return;
		}
		void animate(tilt, 0, {
			type: 'spring',
			stiffness: 160,
			damping: 12,
			onUpdate: (value) => (tilt = value)
		});
	}

	// Dragging: the card follows the pointer, and on letting go it carries on with the speed it had
	let dragging = false;
	let lastX = 0;
	let lastY = 0;
	let lastTime = 0;
	let speed = 0;
	let moved = 0;

	function down(event: PointerEvent) {
		if (event.button !== 0 || !revealed) return;
		turning?.stop();
		dragging = true;
		moved = 0;
		speed = 0;
		lastX = event.clientX;
		lastY = event.clientY;
		lastTime = performance.now();
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function drag(event: PointerEvent) {
		if (!dragging || !moving || !animate) return;
		const now = performance.now();
		const dx = event.clientX - lastX;
		const dy = event.clientY - lastY;
		speed = 0.7 * speed + 0.3 * ((dx * 0.6) / Math.max(1, now - lastTime)) * 1000;
		angle += dx * 0.6;
		tilt = Math.max(-25, Math.min(25, tilt - dy * 0.3));
		moved += Math.abs(dx) + Math.abs(dy);
		lastX = event.clientX;
		lastY = event.clientY;
		lastTime = now;
	}

	function up() {
		if (!dragging) return;
		dragging = false;
		level();
		if (moved < 8) {
			// A tap flips it
			sound.play('cards', 'pop-small', 0.6);
			settle(Math.round(angle / 180) * 180 + 180);
		} else {
			// Aim for the nearest face, counting where the speed would carry it
			settle(Math.round((angle + speed * 0.3) / 180) * 180, speed);
		}
	}

	function keys(event: KeyboardEvent) {
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault();
			settle(Math.round(angle / 180) * 180 + (event.key === 'ArrowLeft' ? -180 : 180));
		}
	}

	// Where the card in the grid is, as a move and a size from where the big card sits
	function fromSource(): { x: number; y: number; scale: number } | undefined {
		if (!stage || !target) return undefined;
		// A card with nowhere to fly from (a new achievement) comes in from above
		if (!target.source) return { x: 0, y: -window.innerHeight * 0.8, scale: 0.6 };
		const from = target.source.getBoundingClientRect();
		const to = stage.getBoundingClientRect();
		return {
			x: from.left + from.width / 2 - (to.left + to.width / 2),
			y: from.top + from.height / 2 - (to.top + to.height / 2),
			scale: from.width / to.width
		};
	}

	async function open() {
		if (!dialog || !target) return;
		closing = false;
		ready = false;
		raysOn = false;
		angle = 0;
		tilt = 0;
		revealed = !target.reveal;
		if (target.reveal) angle = 180;
		dialog.showModal();
		if (lively && !target.reveal) sound.play('cards', rarity.popSound);
		if (!moving) {
			ready = true;
			if (target.reveal) {
				angle = 0;
				revealed = true;
				sound.play('fanfare', rarity.fanfare);
			}
			return;
		}
		animate ??= (await loadMotion()).animate;
		const start = fromSource();
		if (!start || !flip) {
			ready = true;
			return;
		}
		// Put the big card exactly over the small one, show it, then let it spring out
		await animate(flip, start, { duration: 0 });
		ready = true;
		await animate(flip, { x: 0, y: 0, scale: 1 }, { type: 'spring', stiffness: 130, damping: 15 });
		if (!lively) return;
		if (target?.reveal) {
			await celebrate();
			return;
		}
		if (grand) settle(360);
		await finale();
	}

	async function close() {
		if (!dialog?.open || closing) return;
		closing = true;
		const home = fromSource();
		if (moving && animate && flip && home) {
			turning?.stop();
			await Promise.all([
				animate(flip, home, { type: 'spring', stiffness: 200, damping: 24 }),
				animate(angle, Math.round(angle / 360) * 360, {
					duration: 0.3,
					onUpdate: (value) => (angle = value)
				})
			]);
		}
		dialog.close();
	}

	// Opens when a card is chosen. untrack: only `target` and `dialog` should start this.
	$effect(() => {
		if (target && dialog && !dialog.open) untrack(() => void open());
	});
</script>

<!-- A click on the dark area around the card closes it -->
<dialog
	bind:this={dialog}
	aria-label={target
		? `${target.reveal ? 'You earned: ' : ''}${target.achievement.title}, ${rarity.label}`
		: 'Achievement'}
	oncancel={(event) => {
		event.preventDefault();
		void close();
	}}
	onclose={() => {
		raysOn = false;
		onclose();
	}}
	onclick={(event) => {
		if (event.target === dialog) void close();
	}}
	onkeydown={keys}
	class="fixed inset-0 m-0 hidden h-dvh max-h-none w-dvw max-w-none items-center justify-center overflow-hidden bg-transparent p-0 text-foreground backdrop:bg-black/75 backdrop:backdrop-blur-sm open:flex"
>
	{#if target}
		<div class="flex flex-col items-center gap-4">
			<div bind:this={stage} class="relative w-[min(20rem,78vw)]">
				{#if raysOn}
					<div
						bind:this={rays}
						class="rays pointer-events-none absolute -inset-[70%] {rarity.text}"
						style="opacity: 0"
						aria-hidden="true"
					></div>
				{/if}
				<div
					bind:this={flip}
					class="relative [perspective:1000px]"
					style="opacity: {ready ? 1 : 0}"
				>
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						class="relative aspect-[5/7] cursor-grab touch-none select-none [transform-style:preserve-3d] active:cursor-grabbing"
						style="transform: rotateX({tilt}deg) rotateY({angle}deg)"
						onpointerdown={down}
						onpointermove={drag}
						onpointerup={up}
						onpointercancel={up}
					>
						<div class="absolute inset-0 [backface-visibility:hidden]" aria-hidden={showingBack}>
							<AchievementFace
								achievement={target.achievement}
								held={target.held}
								{visitor}
								number={target.number}
								fx={lively && moving}
								mx={50 + 45 * Math.sin((angle * Math.PI) / 180)}
								my={35 + tilt}
								flat
								big
							/>
						</div>
						<div
							class="absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden]"
							aria-hidden={!showingBack}
						>
							{#if revealed}
								<div
									class="flex h-full flex-col gap-3 rounded-xl border-4 bg-linear-to-b p-5 {rarity.frame} {rarity.tint} to-background"
								>
									<p class="text-sm font-bold tracking-wide uppercase {rarity.text}">
										{rarity.label}{category ? ` · ${category.label}` : ''}
									</p>
									<h3 class="text-2xl leading-tight font-bold">{target.achievement.title}</h3>
									<p class="text-base">{target.achievement.description}</p>
									<p class="mt-auto text-sm font-semibold">
										{#if target.held}
											{earned ? `Earned on ${earned}` : 'Earned'}
										{:else if visitor}
											Join the Dojo to earn this
										{:else}
											Not earned yet
										{/if}
									</p>
									<p class="text-sm text-muted-foreground">
										#{String(target.number).padStart(2, '0')}
									</p>
								</div>
							{:else}
								<div
									class="flex h-full flex-col items-center justify-center gap-3 rounded-xl border-4 border-primary bg-linear-to-b from-primary/30 to-background p-5 text-center"
								>
									<p class="text-8xl font-bold" aria-hidden="true">?</p>
									<p class="text-xl font-bold">New achievement!</p>
								</div>
							{/if}
						</div>
					</div>
					<!-- Where the burst flies from -->
					<AchievementBurst bind:this={burster} gem={rarity.gem} />
				</div>
			</div>
			<p class="text-sm text-white/80">Drag the card to spin it, or tap it to flip it.</p>
			{#if pinProblem}
				<p role="alert" class="rounded bg-black/60 px-3 py-1 text-sm text-white">{pinProblem}</p>
			{/if}
			<div class="flex flex-wrap justify-center gap-2">
				<button
					type="button"
					onclick={() => settle(Math.round(angle / 180) * 180 + 180)}
					class="rounded border border-white/40 bg-black/40 px-4 py-2 font-semibold text-white hover:border-white"
				>
					Flip card
				</button>
				{#if target.held && !visitor}
					<button
						type="button"
						onclick={() => void celebrate()}
						class="rounded border border-white/40 bg-black/40 px-4 py-2 font-semibold text-white hover:border-white"
					>
						Celebrate again
					</button>
				{/if}
				{#if onpin && target.held && !visitor}
					<button
						type="button"
						aria-pressed={pinned}
						disabled={pinning}
						onclick={() => void togglePin()}
						class="rounded border border-white/40 bg-black/40 px-4 py-2 font-semibold text-white hover:border-white disabled:opacity-60"
					>
						{pinned ? 'Unpin' : 'Pin to my profile'}
					</button>
				{/if}
				<button
					type="button"
					onclick={() => void close()}
					class="rounded border border-white/40 bg-black/40 px-4 py-2 font-semibold text-white hover:border-white"
				>
					{target.reveal ? 'Awesome!' : 'Close'}
				</button>
			</div>
		</div>
	{/if}
</dialog>

<style>
	/* Slowly turning rays of light behind an epic or legendary card, fading out towards the edge */
	.rays {
		background: repeating-conic-gradient(from 0deg, currentColor 0deg 5deg, transparent 5deg 15deg);
		mask-image: radial-gradient(circle, black 15%, transparent 65%);
		opacity: 0.35;
	}
	dialog::backdrop {
		transition: opacity 0.3s;
	}
	@starting-style {
		dialog[open]::backdrop {
			opacity: 0;
		}
	}
</style>
