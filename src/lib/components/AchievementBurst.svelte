<script lang="ts">
	// A burst of little squares that fly out from the middle of whatever it is placed in, fall a little
	// and fade. Call `fire(count, reach)` on it (bind:this). `gem` is the Tailwind background class of
	// the card's rarity colour, and every third square is white. Used by the grid card (when it is
	// charged up) and the big card. The movement is Motion, which `fire` downloads if needed, so ask
	// `motion.allowed(...)` before calling it.
	import { loadMotion } from '#lib/animate.ts';

	let { gem }: { gem: string } = $props();

	type Piece = {
		id: number;
		dx: number;
		dy: number;
		turn: number;
		seconds: number;
		bright: boolean;
	};
	type Animate = Awaited<ReturnType<typeof loadMotion>>['animate'];

	let pieces = $state<Piece[]>([]);
	let nextPiece = 0;
	let animate: Animate | undefined;

	// Flies one piece out, falling as it goes, and takes it out of the list when it lands
	function flyOut(node: HTMLElement, piece: Piece) {
		if (!animate) return;
		void animate(
			node,
			{
				x: [0, piece.dx],
				y: [0, piece.dy, piece.dy + 90],
				rotate: [0, piece.turn],
				scale: [1, 1, 0.2],
				opacity: [1, 1, 0]
			},
			{ duration: piece.seconds, ease: 'easeOut' }
		).then(() => {
			pieces = pieces.filter((other) => other.id !== piece.id);
		});
	}

	// `count` squares, flying out about `reach` times as far as usual
	export async function fire(count: number, reach = 1): Promise<void> {
		animate ??= (await loadMotion()).animate;
		pieces = [
			...pieces,
			...Array.from({ length: count }, (_unused, i) => {
				const way = Math.random() * Math.PI * 2;
				const far = (60 + Math.random() * 90) * reach * (1 + count / 100);
				return {
					id: nextPiece++,
					dx: Math.cos(way) * far,
					dy: Math.sin(way) * far,
					turn: (Math.random() - 0.5) * 540,
					seconds: 0.9 + Math.random() * 0.7,
					bright: i % 3 === 0
				};
			})
		];
	}
</script>

<span class="pointer-events-none absolute inset-0" aria-hidden="true">
	{#each pieces as piece (piece.id)}
		<span
			use:flyOut={piece}
			class="absolute top-1/2 left-1/2 {piece.bright ? 'size-2 bg-white' : `size-3 ${gem}`}"
		></span>
	{/each}
</span>
