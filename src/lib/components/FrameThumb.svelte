<script lang="ts">
	// A small picture of one frame, for the frames strip in the pixel art tool. It is drawn again
	// whenever `stamp` changes (the editor changes the stamp when this frame's picture or the
	// palette changes), so a stroke on one frame doesn't redraw all the others.
	let {
		pixels,
		w,
		h,
		palette,
		stamp,
		size = 40
	}: {
		pixels: Uint8Array;
		w: number;
		h: number;
		palette: string[];
		stamp: string | number;
		size?: number;
	} = $props();

	let canvas = $state<HTMLCanvasElement>();

	$effect(() => {
		void stamp;
		const context = canvas?.getContext('2d');
		if (!context) return;
		const image = context.createImageData(w, h);
		pixels.forEach((value, index) => {
			if (value === 0) return;
			const colour = palette[value - 1] ?? '#000000';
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
	width={w}
	height={h}
	style:width="{size}px"
	style:height="{size}px"
	class="block bg-muted-foreground/10 [image-rendering:pixelated]"
	aria-hidden="true"
></canvas>
