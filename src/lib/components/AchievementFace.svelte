<script lang="ts">
	// The look of one achievement card, with no behaviour: a frame in the rarity's colour, the picture
	// in a window, the name, the rarity (always written as text, not only colour), a number and what it
	// is for. A card not earned yet shows its picture dimmed, with a lock. With `fx` the card shines and
	// sparkles by rarity (rare: foil band, epic: rainbow sheen and sparkles, legendary: gold sweep, glow
	// and embers); the shine follows --mx and --my, which the parent sets from the pointer. Used by
	// AchievementCard (the grid) and AchievementInspect (the big card). With `flat` the card is one flat
	// piece (no floating layers), which a card that turns over needs.
	import type { Snippet } from 'svelte';
	import { artOf } from '#lib/achievements.ts';
	import type { Achievement } from '#lib/achievements.ts';
	import AchievementIcon from '#lib/components/AchievementIcon.svelte';
	import { findRarity } from '#lib/rarity.ts';

	let {
		achievement,
		held,
		visitor = false,
		number,
		fx = false,
		flat = false,
		big = false,
		mx = 50,
		my = 50,
		el = $bindable(),
		children
	}: {
		achievement: Achievement;
		held: boolean;
		visitor?: boolean;
		number: number;
		fx?: boolean;
		flat?: boolean;
		big?: boolean;
		// Where the shine is, in percent across and down the card (the grid card moves it with the pointer)
		mx?: number;
		my?: number;
		el?: HTMLElement;
		children?: Snippet;
	} = $props();

	const rarity = $derived(findRarity(achievement.rarity));
	const art = $derived(artOf(achievement));
	// A picture that does not load (a removed one, no network) falls back to the line icon
	let failed = $state(false);
	// Pieces of sparkle drifting up the card (only epic and legendary)
	const sparkles = $derived(rarity.id === 'legendary' ? 14 : rarity.id === 'epic' ? 8 : 0);
	// The depth of a floating layer, or none for a flat card
	const lift = (px: number) => (flat ? '' : `[transform:translateZ(${px}px)]`);
</script>

<article
	bind:this={el}
	class="card relative aspect-[5/7] {flat
		? '[backface-visibility:hidden]'
		: '[transform-style:preserve-3d]'} {fx ? `fx-${rarity.id}` : ''}"
	style="--mx: {mx}%; --my: {my}%"
	aria-label="{achievement.title}, {rarity.label}{held ? '' : ', not earned yet'}"
>
	<!-- The card itself: tinted background and frame -->
	<div
		class="face-bg absolute inset-0 overflow-hidden rounded-xl border-4 bg-linear-to-b {rarity.frame} {rarity.tint} to-background shadow-md {held
			? `shadow-lg ${rarity.glow}`
			: 'opacity-80'}"
	>
		{#each [...Array(sparkles).keys()] as i (i)}
			<span
				class="sparkle {rarity.text}"
				style="--x: {(i * 37 + 11) % 96}%; --d: {((i * 0.37) % 3).toFixed(2)}s; --t: {(
					2.4 +
					(i % 4) * 0.5
				).toFixed(1)}s; --s: {2 + (i % 3)}px"
			></span>
		{/each}
	</div>

	<!-- The words and picture float at different depths, so tilting gives parallax -->
	<div
		class="absolute inset-0 flex flex-col gap-1 {big ? 'p-4' : 'p-2.5'} {flat
			? ''
			: '[transform-style:preserve-3d]'}"
	>
		<header class="flex {lift(18)} items-start justify-between gap-1">
			<h4 class="line-clamp-2 min-h-[2.4em] {big ? 'text-xl' : 'text-sm'} leading-tight font-bold">
				{achievement.title}
			</h4>
			<span
				class="mt-0.5 size-3 shrink-0 rotate-45 rounded-sm {held
					? rarity.gem
					: 'bg-muted-foreground/50'}"
			></span>
		</header>

		<div
			class="art relative flex min-h-0 flex-1 {lift(
				34
			)} items-center justify-center rounded border-2 bg-black/25 p-2 {rarity.frame} {rarity.text}"
		>
			{#if art && !failed}
				<img
					src={art.src}
					alt={held ? art.alt : ''}
					loading="lazy"
					draggable="false"
					class="relative max-h-full max-w-full object-contain drop-shadow-lg {held
						? 'bob'
						: 'opacity-60 saturate-50'}"
					onerror={() => (failed = true)}
				/>
			{:else}
				<AchievementIcon
					name={achievement.icon}
					class="relative size-1/2 {held ? rarity.text : 'text-muted-foreground'}"
				/>
			{/if}
			{#if !held}
				<span class="absolute top-1 right-1 text-lg" aria-hidden="true">🔒</span>
			{/if}
		</div>

		<p class="flex {lift(12)} justify-between {big ? 'text-base' : 'text-xs'}">
			<span class="font-bold {rarity.text}">{rarity.label}</span>
			<span class="text-muted-foreground">#{String(number).padStart(2, '0')}</span>
		</p>
		<p
			class="line-clamp-3 min-h-[3.6em] {big
				? 'text-base'
				: 'text-xs'} leading-snug text-muted-foreground"
		>
			{achievement.description}
		</p>
		{#if !held}
			<p class="{big ? 'text-base' : 'text-xs'} font-semibold">
				{visitor ? 'Join the Dojo to earn this' : 'Not earned yet'}
			</p>
		{/if}
	</div>

	<!-- The shine, over everything -->
	<span class="shine pointer-events-none absolute inset-0 {lift(50)} rounded-xl" aria-hidden="true"
	></span>
	{@render children?.()}
</article>

<style>
	/* The shine sits over the card and is empty unless the card is lively. The pointer position
	   (--mx, --my) moves it. */
	.shine {
		overflow: hidden;
		mix-blend-mode: screen;
	}
	.fx-rare .shine {
		background:
			linear-gradient(
				110deg,
				transparent calc(var(--mx) - 22%),
				rgb(255 255 255 / 0.5) var(--mx),
				transparent calc(var(--mx) + 22%)
			),
			radial-gradient(circle at var(--mx) var(--my), rgb(255 255 255 / 0.25), transparent 50%);
	}
	.fx-epic .shine {
		background:
			conic-gradient(
				from 120deg at var(--mx) var(--my),
				rgb(255 0 128 / 0.5),
				rgb(255 200 0 / 0.5),
				rgb(0 255 160 / 0.5),
				rgb(0 160 255 / 0.5),
				rgb(255 0 128 / 0.5)
			),
			linear-gradient(
				110deg,
				transparent calc(var(--mx) - 20%),
				rgb(255 255 255 / 0.4) var(--mx),
				transparent calc(var(--mx) + 20%)
			);
		opacity: 0.7;
	}
	.fx-legendary .shine {
		background:
			linear-gradient(115deg, transparent 35%, rgb(255 230 140 / 0.7) 50%, transparent 65%),
			radial-gradient(circle at var(--mx) var(--my), rgb(255 220 120 / 0.35), transparent 55%);
		background-size:
			250% 100%,
			100% 100%;
		animation: sweep 3.2s ease-in-out infinite;
	}
	.fx-legendary .face-bg {
		animation: glow 2.4s ease-in-out infinite;
	}
	.fx-rare .bob,
	.fx-epic .bob,
	.fx-legendary .bob {
		animation: bob 3.2s ease-in-out infinite;
	}

	/* Sparkles rise from the bottom of epic and legendary cards, each from its own place and time */
	.sparkle {
		position: absolute;
		bottom: -8px;
		left: var(--x);
		width: var(--s);
		height: var(--s);
		background: currentColor;
		opacity: 0;
		display: none;
	}
	.fx-epic .sparkle,
	.fx-legendary .sparkle {
		display: block;
		animation: rise var(--t) linear var(--d) infinite;
	}

	@keyframes sweep {
		from {
			background-position:
				150% 0,
				0 0;
		}
		to {
			background-position:
				-50% 0,
				0 0;
		}
	}
	@keyframes glow {
		50% {
			box-shadow: 0 0 22px 4px rgb(251 191 36 / 0.7);
		}
	}
	@keyframes bob {
		50% {
			transform: translateY(-4px) scale(1.03);
		}
	}
	@keyframes rise {
		0% {
			opacity: 0;
			transform: translateY(0);
		}
		15% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
			transform: translateY(-260px);
		}
	}
</style>
