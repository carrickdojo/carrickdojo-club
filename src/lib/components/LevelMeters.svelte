<script lang="ts">
	// Level meters, like the lights on a mixing desk: one tall bar for each part of the beat (the
	// drums, each instrument, and the whole mix on the right). A bar rises with how loud that part
	// is and a small line holds the highest level for a moment. They are drawn many times a second,
	// only while the beat plays and only if movement is allowed (My look, Motion); otherwise they
	// stay empty.
	import { onMount } from 'svelte';
	import { motion } from '#lib/motion.svelte.ts';

	let {
		active,
		getLevels,
		colours
	}: {
		active: boolean;
		// Give the latest level of each bar, from 0 (silent) to 1 (as loud as it gets)
		getLevels: () => number[];
		// One CSS colour (or variable) for each bar
		colours: string[];
	} = $props();

	let canvas = $state<HTMLCanvasElement>();
	let frame = 0;
	// The highest level of each bar lately, which falls slowly
	let peaks: number[] = [];

	const BAR = 8;
	const GAP = 4;
	const HEIGHT = 44;
	const width = $derived(colours.length * (BAR + GAP) - GAP);

	function draw(): void {
		const element = canvas;
		const context = element?.getContext('2d');
		if (!element || !context) return;
		context.clearRect(0, 0, element.width, element.height);
		const levels = active ? getLevels() : [];
		colours.forEach((colour, index) => {
			const level = Math.min(1, Math.max(0, levels[index] ?? 0));
			peaks[index] = Math.max(level, (peaks[index] ?? 0) - 0.015);
			const x = index * (BAR + GAP);
			// The colour is read here because a canvas cannot use a CSS variable by itself
			const tint = colour.startsWith('var(')
				? getComputedStyle(element).getPropertyValue(colour.slice(4, -1)).trim() || '#fb923c'
				: colour;
			// The empty slot, then the bar, then the line that holds the peak
			context.globalAlpha = 0.18;
			context.fillStyle = tint;
			context.fillRect(x, 0, BAR, HEIGHT);
			context.globalAlpha = 1;
			const bar = Math.max(level > 0 ? 2 : 0, level * HEIGHT);
			context.fillRect(x, HEIGHT - bar, BAR, bar);
			if (peaks[index] > 0.02) context.fillRect(x, HEIGHT - peaks[index] * HEIGHT - 2, BAR, 2);
		});
	}

	function loop(): void {
		draw();
		frame = requestAnimationFrame(loop);
	}

	$effect(() => {
		cancelAnimationFrame(frame);
		peaks = [];
		if (active && motion.allowed('screens')) loop();
		else draw();
		return () => cancelAnimationFrame(frame);
	});
	onMount(() => {
		draw();
		return () => cancelAnimationFrame(frame);
	});
</script>

<div class="shrink-0 rounded-xl bg-muted p-1.5" aria-hidden="true">
	<canvas
		bind:this={canvas}
		{width}
		height={HEIGHT}
		class="rounded-md bg-background/60 p-0"
		style:width="{width}px"
		style:height="{HEIGHT}px"
	></canvas>
</div>
