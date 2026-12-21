<script lang="ts">
	// Tests the Motion library in our own setup: the small version, the full version, springs, and
	// animating a transform one part at a time. Not part of the site (see +page.ts). Each demo loads
	// the library only when it is first used, and every one follows the motion settings.
	import { onMount } from 'svelte';
	import { loadMotion, loadMotionMini, SPRING } from '#lib/animate.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import Page from '#lib/components/Page.svelte';

	onMount(() => motion.init());

	// 'screens' is the existing motion setting for small movements
	const allowed = $derived(motion.allowed('screens'));
	let loaded = $state('nothing yet');

	let popBox: HTMLElement | undefined = $state();
	let row: HTMLElement | undefined = $state();
	let card: HTMLElement | undefined = $state();
	let flipped = $state(false);

	// When motion is off, things jump instead of moving
	const still = { duration: 0 };

	async function pop() {
		if (!popBox) return;
		const { animate } = await loadMotionMini();
		loaded = 'the small version';
		animate(
			popBox,
			{ transform: ['scale(1)', 'scale(1.4) rotate(12deg)', 'scale(1)'] },
			allowed ? { duration: 0.5 } : still
		);
	}

	async function bounce() {
		if (!row) return;
		const { animate, stagger } = await loadMotion();
		loaded = 'the full version';
		const boxes = [...row.children];
		await animate(boxes, { y: -32 }, allowed ? { ...SPRING, delay: stagger(0.08) } : still);
		await animate(boxes, { y: 0 }, allowed ? { ...SPRING, delay: stagger(0.08) } : still);
	}

	// The card leans towards the pointer, and springs back when it leaves
	async function lean(event: PointerEvent) {
		if (!card || !allowed) return;
		const { animate } = await loadMotion();
		loaded = 'the full version';
		const box = card.getBoundingClientRect();
		const x = (event.clientX - box.left) / box.width - 0.5;
		const y = (event.clientY - box.top) / box.height - 0.5;
		animate(card, { rotateY: x * 24 + (flipped ? 180 : 0), rotateX: -y * 24 }, { duration: 0.15 });
	}

	async function settle() {
		if (!card) return;
		const { animate } = await loadMotion();
		animate(card, { rotateX: 0, rotateY: flipped ? 180 : 0 }, allowed ? SPRING : still);
	}

	async function flip() {
		if (!card) return;
		flipped = !flipped;
		const { animate } = await loadMotion();
		loaded = 'the full version';
		animate(card, { rotateY: flipped ? 180 : 0, rotateX: 0 }, allowed ? SPRING : still);
	}
</script>

<svelte:head>
	<title>Motion test | CarrickDojo Club</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<Page class="space-y-8">
	<div>
		<h1 class="mb-2 text-3xl font-bold">🧪 Motion test</h1>
		<p>
			For the webmaster only (this page is "not found" on the live site). Motion is allowed here:
			<strong>{allowed ? 'yes' : 'no, so the demos jump instead of moving'}</strong>. Library loaded
			so far: <strong>{loaded}</strong>.
		</p>
	</div>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">1. The small version</h2>
		<button type="button" class="rounded border px-3 py-1" onclick={pop}>Pop</button>
		<div bind:this={popBox} class="size-16 rounded bg-orange-500"></div>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">2. Full version: springs and a stagger</h2>
		<button type="button" class="rounded border px-3 py-1" onclick={bounce}>Bounce</button>
		<div bind:this={row} class="flex gap-2">
			{#each [0, 1, 2, 3, 4] as n (n)}
				<div class="size-10 rounded bg-green-500"></div>
			{/each}
		</div>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">3. A card: leans towards the pointer, click to flip</h2>
		<div style="perspective: 700px" class="w-48">
			<button
				type="button"
				bind:this={card}
				onpointermove={lean}
				onpointerleave={settle}
				onclick={flip}
				aria-label="Flip the card"
				class="relative block h-64 w-48 cursor-pointer"
				style="transform-style: preserve-3d"
			>
				<span
					class="absolute inset-0 flex items-center justify-center rounded-xl border-4 border-blue-500 bg-slate-900 text-2xl text-white"
					style="backface-visibility: hidden"
				>
					Front
				</span>
				<span
					class="absolute inset-0 flex items-center justify-center rounded-xl border-4 border-purple-500 bg-slate-800 text-2xl text-white"
					style="backface-visibility: hidden; transform: rotateY(180deg)"
				>
					Back
				</span>
			</button>
		</div>
	</section>
</Page>
