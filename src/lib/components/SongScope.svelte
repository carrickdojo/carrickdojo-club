<script lang="ts">
	// The picture of the sound in Song Maker. Press it to change how it looks, or right-click it for the
	// whole list: bars, mirrored bars, a wave, or a rolling picture of the sound (like a "spectrogram").
	// It is drawn from numbers Tone.js gives us about the sound, many times a second, only while the song
	// plays and only if movement is allowed (My look, Motion). Otherwise it stays flat.
	import { onMount } from 'svelte';
	import { motion } from '#lib/motion.svelte.ts';
	import type { MenuEntry } from '#lib/menu.ts';
	import { SCOPE_MODES, type ScopeMode } from '#lib/scope-modes.ts';
	import { openOwnMenu } from '#lib/own-menu.svelte.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';

	let {
		active,
		mode = $bindable('bars'),
		getWave,
		getBars
	}: {
		active: boolean;
		mode?: ScopeMode;
		// The latest numbers: the wave from -1 to 1, and the bars in decibels (about -100 to 0)
		getWave: () => Float32Array | undefined;
		getBars: () => Float32Array | undefined;
	} = $props();

	let canvas = $state<HTMLCanvasElement>();
	let frame = 0;
	// The tops of the bars fall slowly, like the caps in a music player
	let peaks: number[] = [];
	let smooth: number[] = [];
	// The rolling picture keeps what it drew a moment ago
	let rolled: HTMLCanvasElement | undefined;

	// The theme's colours as the canvas needs them (a canvas cannot read a CSS variable by itself)
	const COLOURS = ['--cat-me', '--cat-make', '--cat-learn', '--cat-club', '--cat-mentor'];
	function palette(element: HTMLElement): string[] {
		const style = getComputedStyle(element);
		return COLOURS.map((name) => style.getPropertyValue(name).trim() || '#fb923c');
	}

	function level(value: number | undefined): number {
		// -100 dB is silence and -30 dB is loud
		return value === undefined ? 0 : Math.min(1, Math.max(0, (value + 100) / 70));
	}

	function draw(): void {
		if (!canvas) return;
		const context = canvas.getContext('2d');
		if (!context) return;
		const { width, height } = canvas;
		const colours = palette(canvas);
		const levels = active ? getBars() : undefined;
		const count = levels?.length ?? 32;
		if (mode !== 'rolling') context.clearRect(0, 0, width, height);
		for (let index = 0; index < count; index += 1) {
			const target = level(levels?.[index]);
			smooth[index] = (smooth[index] ?? 0) * 0.6 + target * 0.4;
			peaks[index] = Math.max(smooth[index], (peaks[index] ?? 0) - 0.012);
		}
		if (mode === 'bars' || mode === 'mirror') {
			const gap = 2;
			const each = width / count;
			const gradient = context.createLinearGradient(0, 0, width, 0);
			colours.forEach((colour, index) =>
				gradient.addColorStop(index / (colours.length - 1), colour)
			);
			context.fillStyle = gradient;
			for (let index = 0; index < count; index += 1) {
				const x = index * each + gap / 2;
				if (mode === 'bars') {
					const barHeight = Math.max(2, smooth[index] * height);
					context.globalAlpha = 0.55 + smooth[index] * 0.45;
					context.fillRect(x, height - barHeight, each - gap, barHeight);
					context.globalAlpha = 1;
					context.fillRect(x, height - Math.max(3, peaks[index] * height) - 2, each - gap, 2);
				} else {
					const half = Math.max(1, (smooth[index] * height) / 2);
					context.globalAlpha = 0.55 + smooth[index] * 0.45;
					context.fillRect(x, height / 2 - half, each - gap, half * 2);
					context.globalAlpha = 1;
				}
			}
		} else if (mode === 'wave') {
			const wave = active ? getWave() : undefined;
			const middle = height / 2;
			const gradient = context.createLinearGradient(0, 0, width, 0);
			colours.forEach((colour, index) =>
				gradient.addColorStop(index / (colours.length - 1), colour)
			);
			context.lineWidth = 2.5;
			context.lineJoin = 'round';
			context.strokeStyle = gradient;
			context.shadowColor = colours[1];
			context.shadowBlur = 8;
			context.beginPath();
			if (wave && wave.length > 0) {
				wave.forEach((sample, index) => {
					const x = (index / (wave.length - 1)) * width;
					const y = middle - sample * middle * 0.9;
					if (index === 0) context.moveTo(x, y);
					else context.lineTo(x, y);
				});
			} else {
				context.moveTo(0, middle);
				context.lineTo(width, middle);
			}
			context.stroke();
			context.shadowBlur = 0;
		} else if (mode === 'rolling') {
			// Everything slides one pixel to the left, and the newest sound is drawn at the right edge
			rolled ??= document.createElement('canvas');
			rolled.width = width;
			rolled.height = height;
			const copy = rolled.getContext('2d');
			copy?.drawImage(canvas, 0, 0);
			context.clearRect(0, 0, width, height);
			context.drawImage(rolled, -2, 0);
			const each = height / count;
			for (let index = 0; index < count; index += 1) {
				const strength = smooth[index];
				context.fillStyle =
					colours[Math.min(colours.length - 1, Math.floor(strength * colours.length))];
				context.globalAlpha = Math.min(1, strength * 1.4);
				context.fillRect(width - 2, height - (index + 1) * each, 2, Math.ceil(each));
			}
			context.globalAlpha = 1;
		}
	}

	function loop(): void {
		draw();
		frame = requestAnimationFrame(loop);
	}

	// Starting again (another picture, or the song stopped) begins from a clean canvas
	$effect(() => {
		void mode;
		peaks = [];
		smooth = [];
		canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
		cancelAnimationFrame(frame);
		if (active && mode !== 'off' && motion.allowed('screens')) loop();
		else if (mode !== 'rolling') draw();
		return () => cancelAnimationFrame(frame);
	});
	onMount(() => () => cancelAnimationFrame(frame));

	const current = $derived(SCOPE_MODES.find((one) => one.id === mode) ?? SCOPE_MODES[0]);
	function next(): void {
		const at = SCOPE_MODES.findIndex((one) => one.id === mode);
		mode = SCOPE_MODES[(at + 1) % SCOPE_MODES.length].id;
	}
	function menu(event: MouseEvent): void {
		event.preventDefault();
		openOwnMenu(event.clientX, event.clientY, 'Picture of the sound', entries());
	}
	function entries(): MenuEntry[] {
		return [
			{ heading: 'Picture of the sound' },
			...SCOPE_MODES.map((one): MenuEntry => ({
				label: one.label,
				icon: one.id === mode ? 'check' : undefined,
				action: () => (mode = one.id)
			}))
		];
	}
</script>

{#if mode !== 'off'}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					onclick={next}
					aria-label="Picture of the sound: {current.label}. Press to change it."
					oncontextmenu={menu}
					class="group relative block shrink-0 overflow-hidden rounded-xl border-2 border-muted-foreground/30 bg-background/70 outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
				>
					<canvas
						bind:this={canvas}
						width="224"
						height="56"
						class="block h-14 w-56"
						aria-hidden="true"
					></canvas>
					<span
						class="pointer-events-none absolute top-1 left-1.5 flex items-center gap-1 rounded-full bg-background/70 px-1.5 text-[0.65rem] font-bold tracking-wide text-muted-foreground uppercase"
					>
						<SetIcon name="audio-lines" class="size-3" />
						{current.label}
					</span>
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content class="max-w-60">
			{current.help} Press it to change the picture, or right-click for the list.
		</Tooltip.Content>
	</Tooltip.Root>
{:else}
	<button
		type="button"
		onclick={next}
		aria-label="Show the picture of the sound"
		oncontextmenu={menu}
		class="flex h-9 items-center gap-1.5 rounded-full border-2 border-muted-foreground/40 px-3 text-sm font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
	>
		<SetIcon name="audio-lines" class="size-4" />
		Show picture
	</button>
{/if}
