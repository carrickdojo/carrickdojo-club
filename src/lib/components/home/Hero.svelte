<script lang="ts">
	// The big tile at the top of the front page: the roundel, a headline that types itself out,
	// one line about the club, a row of belts and the "Come along" button. The symbols drifting
	// behind are decoration only, so screen readers skip them. Plain CSS, off for reduced motion.
	import { resolve } from '$app/paths';
	import roundel from '#lib/assets/coderdojo-roundel.svg';
	import Belt from '#lib/components/Belt.svelte';
	import Tile from '#lib/components/home/Tile.svelte';
	import { BELTS } from '#lib/belts.ts';

	// The symbols floating behind the text, and where each one sits (left, top, seconds, delay)
	const symbols = [
		{ text: '{ }', left: '8%', top: '12%', time: 11, delay: 0 },
		{ text: '</>', left: '62%', top: '8%', time: 13, delay: -4 },
		{ text: '=>', left: '84%', top: '42%', time: 9, delay: -2 },
		{ text: ';', left: '46%', top: '70%', time: 12, delay: -6 },
		{ text: '[ ]', left: '16%', top: '78%', time: 10, delay: -3 },
		{ text: '#!', left: '76%', top: '82%', time: 14, delay: -8 }
	];
</script>

<Tile
	order={0}
	class="min-h-80 justify-between gap-6 border-stone-900 bg-stone-900 text-stone-50 sm:col-span-2 lg:row-span-2"
>
	<div aria-hidden="true" class="pointer-events-none absolute inset-0 select-none">
		{#each symbols as symbol (symbol.text)}
			<span
				class="symbol absolute font-heading text-3xl font-bold text-orange-400/25"
				style:left={symbol.left}
				style:top={symbol.top}
				style:animation-duration="{symbol.time}s"
				style:animation-delay="{symbol.delay}s"
			>
				{symbol.text}
			</span>
		{/each}
	</div>

	<div class="relative">
		<div class="flex items-center gap-3">
			<img src={roundel} alt="" width="56" height="56" class="size-14" />
			<p class="font-heading text-sm font-semibold tracking-wide text-orange-400 uppercase">
				CoderDojo · Carrick-on-Shannon
			</p>
		</div>
		<h1 class="mt-6 font-heading text-3xl leading-tight font-bold sm:text-5xl">
			<span class="line one block">Learn to code.</span>
			<span class="line two block text-orange-400">Build things.</span>
		</h1>
		<p class="mt-5 max-w-md text-lg opacity-90">
			A coding club for young people in Carrick-on-Shannon, run by volunteer mentors. Make games,
			websites and robots, and earn your belts as you go.
		</p>
		<a
			href={resolve('/(public)/register')}
			class="mt-6 inline-block rounded-full bg-orange-400 px-6 py-2.5 font-semibold text-stone-900 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
		>
			Come along
		</a>
	</div>

	<ul
		class="relative flex flex-wrap gap-1 self-start rounded-2xl bg-stone-100 p-2"
		aria-label="The eight belts"
	>
		{#each BELTS as belt, index (belt.id)}
			<li class="belt" style:--n={index}>
				<Belt hex={belt.hex} state="earned" class="h-6 w-14" />
				<span class="sr-only">{belt.label} belt</span>
			</li>
		{/each}
	</ul>
</Tile>

<style>
	/* The headline types out: each line grows from nothing to its full width in steps, one letter
	   at a time. The width is counted in characters ("ch"), which is exact in a monospace font. */
	.line {
		overflow: hidden;
		white-space: nowrap;
		width: 0;
	}
	.one {
		animation: type-one 1.1s steps(14) 0.4s forwards;
	}
	.two {
		/* The cursor blinks after the last letter */
		border-right: 0.12em solid currentColor;
		animation:
			type-two 1.1s steps(13) 1.6s forwards,
			caret 0.8s step-end 2.7s infinite;
	}
	@keyframes type-one {
		to {
			width: 14ch;
		}
	}
	@keyframes type-two {
		to {
			width: 13ch;
		}
	}
	@keyframes caret {
		50% {
			border-color: transparent;
		}
	}

	/* The belts pop in one after another, like earning them */
	.belt {
		animation: pop 0.4s ease-out both;
		animation-delay: calc(2.4s + var(--n) * 120ms);
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.5) rotate(-8deg);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	.symbol {
		animation: drift ease-in-out infinite alternate;
	}
	@keyframes drift {
		from {
			transform: translateY(0) rotate(-6deg);
		}
		to {
			transform: translateY(-1.5rem) rotate(6deg);
		}
	}

	/* Less movement: show the finished headline and belts, and keep the symbols still */
	@media (prefers-reduced-motion: reduce) {
		.line {
			width: auto;
			animation: none;
			border-right: 0;
		}
		.belt,
		.symbol {
			animation: none;
		}
	}
</style>
