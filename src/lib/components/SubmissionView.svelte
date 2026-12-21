<script lang="ts">
	// Shows a handed-in project: pixel art is drawn big and sharp (and moves, if it has frames and
	// the member's motion settings allow it), and a web page runs in the safe sandbox. Used for
	// reviewing and for presenting.
	import { untrack } from 'svelte';
	import SandboxFrame from '#lib/components/SandboxFrame.svelte';
	import { motion } from '#lib/motion.svelte.ts';
	import { unpackPixels, type PixelData } from '#lib/pixel.ts';

	let {
		pixel,
		code,
		class: className = ''
	}: { pixel: PixelData | null; code: string | null; class?: string } = $props();

	let canvas = $state<HTMLCanvasElement>();
	let frameIndex = $state(0);
	let moving = $derived(
		pixel !== null && pixel.frames.length > 1 && motion.loaded && motion.allowed('avatars')
	);
	let sandbox = $state<{ run: () => void; stop: () => void }>();

	// Draws the current frame
	$effect(() => {
		if (!pixel || !canvas) return;
		const context = canvas.getContext('2d');
		const frame = pixel.frames[frameIndex % pixel.frames.length];
		const bytes = unpackPixels(frame.pixels);
		if (!context || !bytes) return;
		const image = context.createImageData(pixel.w, pixel.h);
		bytes.forEach((value, index) => {
			if (value === 0) return;
			const colour = pixel.palette[value - 1] ?? '#000000';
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

	// Moves on to the next frame after this frame's time (never faster than 100 ms)
	$effect(() => {
		if (!pixel || !moving) {
			frameIndex = 0;
			return;
		}
		const frame = pixel.frames[frameIndex % pixel.frames.length];
		const timer = setTimeout(() => (frameIndex += 1), Math.max(100, frame.ms));
		return () => clearTimeout(timer);
	});

	// A web page starts running when it is shown
	$effect(() => {
		// `run` reads and changes the frame's own state, which this effect must not watch
		if (code !== null && sandbox) untrack(() => sandbox?.run());
	});
</script>

{#if pixel}
	<div
		role="img"
		aria-label="The pixel art"
		class="flex items-center justify-center bg-muted-foreground/10 p-2 {className}"
	>
		<canvas
			bind:this={canvas}
			width={pixel.w}
			height={pixel.h}
			aria-hidden="true"
			class="max-h-full max-w-full [image-rendering:pixelated]"
			style:aspect-ratio="{pixel.w} / {pixel.h}"
			style:height="100%"
		></canvas>
	</div>
{:else if code !== null}
	<SandboxFrame bind:this={sandbox} {code} class="h-full {className}" />
{:else}
	<p class="p-6 text-muted-foreground">This kind of project can't be shown here yet.</p>
{/if}
