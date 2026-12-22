<script lang="ts">
	// Draws a sound as a picture: height is how far the speaker is pushed, and time goes left to
	// right. A long sound is squeezed into thin columns (the lowest and highest number in each); a
	// short stretch is drawn as a line through every number. The colour is the text colour, so it works
	// by day and by night. Used by the sound effect maker and the sound lab.
	import { peaks } from '#lib/audio.ts';

	let {
		samples,
		scale = 'auto',
		columns = 480,
		label,
		class: className = ''
	}: {
		samples: Float32Array;
		// How tall a wave of this height draws: 'auto' makes the loudest part fill the picture, a
		// number (0 to 1) draws waves true to size, so a quiet sound looks small.
		scale?: 'auto' | number;
		// How many thin columns a long sound is squeezed into
		columns?: number;
		// What the picture shows, for people who can't see it
		label: string;
		class?: string;
	} = $props();

	const WIDTH = 1000;
	const HEIGHT = 200;
	const MIDDLE = HEIGHT / 2;

	// The number that reaches the top of the picture
	const top = $derived.by(() => {
		if (scale !== 'auto') return Math.max(0.001, scale);
		let loudest = 0;
		for (let i = 0; i < samples.length; i += Math.max(1, Math.floor(samples.length / 4000)))
			loudest = Math.max(loudest, Math.abs(samples[i]));
		return Math.max(loudest, 0.02);
	});

	// The picture's outline, as the drawing instructions an SVG path understands
	const path = $derived.by(() => {
		const y = (value: number): number =>
			MIDDLE - Math.max(-1, Math.min(1, value / top)) * (MIDDLE - 4);
		if (samples.length === 0) return '';
		if (samples.length <= columns * 2) {
			// A short stretch: a line through every number
			let line = '';
			for (let i = 0; i < samples.length; i++) {
				const x = (i / Math.max(1, samples.length - 1)) * WIDTH;
				line += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y(samples[i]).toFixed(1)}`;
			}
			return line;
		}
		// A long sound: one thin bar for each column
		return peaks(samples, columns)
			.map((column, index) => {
				const x = ((index + 0.5) / columns) * WIDTH;
				const high = y(column.max);
				const low = Math.max(y(column.min), high + 1);
				return `M${x.toFixed(1)} ${high.toFixed(1)}V${low.toFixed(1)}`;
			})
			.join('');
	});
</script>

<svg
	viewBox="0 0 {WIDTH} {HEIGHT}"
	preserveAspectRatio="none"
	role="img"
	aria-label={label}
	class="block w-full rounded border border-muted-foreground/30 bg-muted/30 text-primary {className}"
>
	<!-- The quiet line in the middle: no push, no pull -->
	<line
		x1="0"
		y1={MIDDLE}
		x2={WIDTH}
		y2={MIDDLE}
		stroke="currentColor"
		stroke-opacity="0.3"
		stroke-dasharray="6 6"
		vector-effect="non-scaling-stroke"
	/>
	<path
		d={path}
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linejoin="round"
		vector-effect="non-scaling-stroke"
	/>
</svg>
