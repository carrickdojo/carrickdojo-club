<script lang="ts">
	// A small picture of an avatar, drawn on a canvas. The avatar parts panel uses one for each
	// choice, so the buttons show what you would get.
	import { composeAvatar, SIZE, type Selection } from '#lib/pixel-parts.ts';

	let { selection, size = 48 }: { selection: Selection; size?: number } = $props();

	let canvas = $state<HTMLCanvasElement>();

	$effect(() => {
		const context = canvas?.getContext('2d');
		if (!context) return;
		const { palette, pixels } = composeAvatar(selection);
		const image = context.createImageData(SIZE, SIZE);
		pixels.forEach((value, index) => {
			if (value === 0) return;
			const colour = palette[value - 1];
			image.data.set(
				[
					parseInt(colour.slice(1, 3), 16),
					parseInt(colour.slice(3, 5), 16),
					parseInt(colour.slice(5, 7), 16),
					255
				],
				index * 4
			);
		});
		context.putImageData(image, 0, 0);
	});
</script>

<canvas
	bind:this={canvas}
	width={SIZE}
	height={SIZE}
	style:width="{size}px"
	style:height="{size}px"
	class="block bg-muted-foreground/10 [image-rendering:pixelated]"
	aria-hidden="true"
></canvas>
