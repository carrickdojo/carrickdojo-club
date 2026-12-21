<script lang="ts">
	// The big tile at the top of the front page. On the left: the roundel, a headline that types
	// itself out, one line about the club and the "Come along" button. On the right: a little code
	// window that types too. Along the bottom: the eight belts, which light up one after another
	// and start again. It is light by day and dark at night. The symbols drifting behind and the
	// code window are decoration only, so screen readers skip them. Plain CSS, off for reduced motion.
	//
	// Room for a character: the bottom right of the code window is left empty, so a mascot can
	// stand there later without moving anything else.
	import { resolve } from '$app/paths';
	import roundel from '#lib/assets/coderdojo-roundel.svg';
	import Belt from '#lib/components/Belt.svelte';
	import Tile from '#lib/components/home/Tile.svelte';
	import { BELTS } from '#lib/belts.ts';

	// The symbols floating behind the text: where each one sits (left, top), its colour, and its
	// drift (seconds, delay). The colours are the site's category colours, written out in full so
	// Tailwind can find them.
	const symbols = [
		{ text: '{ }', left: '40%', top: '10%', colour: 'text-cat-me/35', time: 11, delay: 0 },
		{ text: '</>', left: '62%', top: '6%', colour: 'text-cat-learn/35', time: 13, delay: -4 },
		{ text: '=>', left: '88%', top: '46%', colour: 'text-cat-make/35', time: 9, delay: -2 },
		{ text: ';', left: '46%', top: '72%', colour: 'text-cat-yellow/50', time: 12, delay: -6 },
		{ text: '[ ]', left: '16%', top: '80%', colour: 'text-cat-sessions/35', time: 10, delay: -3 },
		{ text: '#!', left: '76%', top: '84%', colour: 'text-cat-club/35', time: 14, delay: -8 }
	];

	// The code that types itself in the window. Each line is a list of pieces, and each piece has
	// a colour (a belt colour, so the window looks like the belts). The window uses a monospace
	// font, so the length of a line in characters is exact.
	const kinds = {
		comment: 'text-stone-500',
		keyword: 'text-purple-400',
		name: 'text-stone-100',
		number: 'text-yellow-300',
		call: 'text-blue-400',
		word: 'text-green-400'
	};
	type Piece = [keyof typeof kinds, string];
	const code: Piece[][] = [
		[['comment', '// your first game']],
		[
			['keyword', 'let'],
			['name', ' score = '],
			['number', '0'],
			['name', ';']
		],
		[
			['keyword', 'while'],
			['name', ' ('],
			['word', 'learning'],
			['name', ') {']
		],
		[
			['name', '  score += '],
			['word', 'fun'],
			['name', ';']
		],
		[
			['name', '  '],
			['call', 'earnBelt'],
			['name', '(score);']
		],
		[['name', '}']]
	];
	const length = (line: Piece[]) => line.reduce((total, piece) => total + piece[1].length, 0);
</script>

<Tile
	order={0}
	class="min-h-80 justify-between gap-8 border-orange-200 bg-orange-50 text-stone-900 sm:col-span-2 lg:row-span-2 dark:border-stone-900 dark:bg-stone-900 dark:text-stone-50"
>
	<div aria-hidden="true" class="glow pointer-events-none absolute inset-0"></div>

	<div aria-hidden="true" class="pointer-events-none absolute inset-0 select-none">
		{#each symbols as symbol (symbol.text)}
			<span
				class="symbol absolute font-heading text-3xl font-bold {symbol.colour}"
				style:left={symbol.left}
				style:top={symbol.top}
				style:animation-duration="{symbol.time}s"
				style:animation-delay="{symbol.delay}s"
			>
				{symbol.text}
			</span>
		{/each}
	</div>

	<div class="relative grid items-center gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
		<!-- A container, so the headline can size itself to the room this column has -->
		<div class="@container">
			<div class="flex items-center gap-3">
				<img src={roundel} alt="" width="56" height="56" class="size-14" />
				<p
					class="font-heading text-sm font-semibold tracking-wide text-orange-700 uppercase dark:text-orange-400"
				>
					CoderDojo · Carrick-on-Shannon
				</p>
			</div>
			<h1
				class="mt-6 font-heading [font-size:clamp(1.75rem,9.5cqi,4.25rem)] leading-tight font-bold"
			>
				<span class="line one block">Learn to code.</span>
				<span class="line two block text-orange-600 dark:text-orange-400">Build things.</span>
			</h1>
			<p class="mt-5 max-w-xl text-lg text-stone-700 dark:text-stone-200">
				A coding club for young people in Carrick-on-Shannon, run by volunteer mentors. Make games,
				websites and robots, and earn your belts as you go.
			</p>
			<a
				href={resolve('/(public)/register')}
				class="mt-6 inline-block rounded-full bg-orange-400 px-6 py-2.5 font-semibold text-stone-900 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
			>
				Come along
			</a>
		</div>

		<div
			aria-hidden="true"
			class="hidden rounded-2xl border border-stone-800 bg-stone-900 pb-10 shadow-xl select-none md:block dark:border-stone-700 dark:bg-stone-950"
		>
			<div class="flex items-center gap-1.5 border-b border-stone-800 px-4 py-3">
				<span class="size-3 rounded-full bg-red-400"></span>
				<span class="size-3 rounded-full bg-yellow-400"></span>
				<span class="size-3 rounded-full bg-green-400"></span>
				<span class="ml-3 font-mono text-xs text-stone-500">my-first-game.js</span>
			</div>
			<div class="px-4 pt-4 font-mono text-sm leading-7">
				{#each code as line, row (row)}
					<span class="cl block" style:--ch={length(line)} style:--row={row}>
						{#each line as [kind, text], index (index)}<span class={kinds[kind]}>
								{text}
							</span>{/each}
					</span>
				{/each}
			</div>
		</div>
	</div>

	<ul
		class="relative flex flex-wrap gap-1 self-start rounded-2xl bg-white/70 p-2 ring-1 ring-stone-900/10 dark:bg-stone-100 dark:ring-0"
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
	/* A soft orange glow in the top right corner (fainter at night) */
	.glow {
		background: radial-gradient(circle at 92% 8%, rgb(251 146 60 / 0.3), transparent 55%);
	}
	:global([data-theme='night']) .glow {
		background: radial-gradient(circle at 92% 8%, rgb(251 146 60 / 0.1), transparent 55%);
	}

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

	/* The code types out line by line once the headline is done. --ch is the length of the line
	   and --row its place in the window. */
	.cl {
		overflow: hidden;
		white-space: pre;
		width: 0;
		animation: type-code 0.7s steps(var(--ch)) forwards;
		animation-delay: calc(1s + var(--row) * 0.7s);
	}
	@keyframes type-code {
		to {
			width: calc(var(--ch) * 1ch);
		}
	}

	/* The belts light up one after another, like earning them, hold, fade, and start again. Each
	   belt starts a little after the one before it (--n). */
	.belt {
		animation: earn 10s ease-in-out infinite both;
		animation-delay: calc(1.5s + var(--n) * 0.7s);
	}
	@keyframes earn {
		0% {
			opacity: 0.3;
			filter: grayscale(1);
			transform: scale(0.9);
		}
		4% {
			opacity: 1;
			filter: none;
			transform: scale(1.25) rotate(-6deg);
		}
		8%,
		90% {
			opacity: 1;
			filter: none;
			transform: none;
		}
		96%,
		100% {
			opacity: 0.3;
			filter: grayscale(1);
			transform: scale(0.9);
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

	/* Less movement: show the finished headline, code and belts, and keep the symbols still */
	@media (prefers-reduced-motion: reduce) {
		.line,
		.cl {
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
