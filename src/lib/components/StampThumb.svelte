<script lang="ts">
	// A small picture of a stamp, drawn on a canvas. Used by the stamp gallery.
	import { hexToRgb } from '#lib/pixel.ts';
	import type { Stamp } from '#lib/stamps.ts';

	let {
		stamp,
		size = 56,
		tint = '#000000'
	}: {
		stamp: Stamp;
		// The width and height of the square the picture sits in, in screen pixels
		size?: number;
		// The colour for a stamp that has no colours of its own
		tint?: string;
	} = $props();

	let canvas = $state<HTMLCanvasElement>();
	// Big stamps are shown smaller, and small ones bigger, to fit the square
	let scale = $derived(Math.min(8, size / Math.max(stamp.w, stamp.h)));

	$effect(() => {
		const context = canvas?.getContext('2d');
		if (!context) return;
		const image = context.createImageData(stamp.w, stamp.h);
		const colours = (stamp.tint ? [tint] : stamp.palette).map(hexToRgb);
		stamp.cells.forEach((value, index) => {
			if (value === 0) return;
			image.data.set([...colours[value - 1], 255], index * 4);
		});
		context.putImageData(image, 0, 0);
	});
</script>

<span
	class="flex items-center justify-center bg-muted-foreground/10"
	style:width="{size}px"
	style:height="{size}px"
>
	<canvas
		bind:this={canvas}
		width={stamp.w}
		height={stamp.h}
		style:width="{stamp.w * scale}px"
		style:height="{stamp.h * scale}px"
		class="block [image-rendering:pixelated]"
		aria-hidden="true"
	></canvas>
</span>
