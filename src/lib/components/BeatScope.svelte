<script lang="ts">
	// Two small pictures of the sound that is playing: a wave line (the "scope") and bouncing bars
	// (the "spectrum", low sounds on the left and high sounds on the right). They are drawn from
	// numbers Tone.js gives us about the sound, many times a second, only while the beat plays and
	// only if movement is allowed (My look, Motion). Otherwise they stay flat.
	import { onMount } from 'svelte';
	import { motion } from '#lib/motion.svelte.ts';

	let {
		active,
		getWave,
		getBars
	}: {
		active: boolean;
		// Give the latest numbers: the wave from -1 to 1, and the bars in decibels (about -100 to 0)
		getWave: () => Float32Array | undefined;
		getBars: () => Float32Array | undefined;
	} = $props();

	let scope = $state<HTMLCanvasElement>();
	let bars = $state<HTMLCanvasElement>();
	let frame = 0;

	// The brand colour as the canvas needs it (a canvas cannot read a CSS variable by itself)
	function colour(canvas: HTMLCanvasElement): string {
		return getComputedStyle(canvas).getPropertyValue('--scope-colour').trim() || '#fb923c';
	}

	function draw(): void {
		if (!scope || !bars) return;
		const a = scope.getContext('2d');
		const b = bars.getContext('2d');
		if (!a || !b) return;
		const tint = colour(scope);
		a.clearRect(0, 0, scope.width, scope.height);
		b.clearRect(0, 0, bars.width, bars.height);

		const wave = active ? getWave() : undefined;
		a.lineWidth = 2;
		a.lineJoin = 'round';
		a.strokeStyle = tint;
		a.shadowColor = tint;
		a.shadowBlur = 6;
		a.beginPath();
		const middle = scope.height / 2;
		const scopeWidth = scope.width;
		if (wave && wave.length > 0) {
			wave.forEach((sample, index) => {
				const x = (index / (wave.length - 1)) * scopeWidth;
				const y = middle - sample * middle * 0.9;
				if (index === 0) a.moveTo(x, y);
				else a.lineTo(x, y);
			});
		} else {
			a.moveTo(0, middle);
			a.lineTo(scopeWidth, middle);
		}
		a.stroke();

		const levels = active ? getBars() : undefined;
		const count = levels?.length ?? 16;
		const width = bars.width / count;
		b.fillStyle = tint;
		for (let index = 0; index < count; index += 1) {
			// -100 dB is silence and -30 dB is loud
			const level = levels ? Math.min(1, Math.max(0, (levels[index] + 100) / 70)) : 0;
			const height = Math.max(2, level * bars.height);
			b.globalAlpha = 0.45 + level * 0.55;
			b.fillRect(index * width + 1, bars.height - height, width - 2, height);
		}
		b.globalAlpha = 1;
	}

	function loop(): void {
		draw();
		frame = requestAnimationFrame(loop);
	}

	$effect(() => {
		cancelAnimationFrame(frame);
		if (active && motion.allowed('screens')) loop();
		else draw();
		return () => cancelAnimationFrame(frame);
	});
	onMount(() => {
		draw();
		return () => cancelAnimationFrame(frame);
	});
</script>

<div
	class="flex shrink-0 items-center gap-2 rounded-xl bg-muted p-1.5"
	style:--scope-colour="var(--primary)"
	aria-hidden="true"
>
	<canvas bind:this={scope} width="112" height="44" class="h-11 w-28 rounded-md bg-background/60"
	></canvas>
	<canvas bind:this={bars} width="112" height="44" class="h-11 w-28 rounded-md bg-background/60"
	></canvas>
</div>
