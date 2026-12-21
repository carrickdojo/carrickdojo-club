<script lang="ts">
	// The chart on the typing results screen: speed through the test (a thick line), the speed in each
	// second (a thin line), and a cross on any second with a mistake. The colours come from the site
	// theme, so day and night both work. For screen readers the picture has a short description and a
	// hidden table with the same numbers. Nothing moves.
	import type { Sample } from '#lib/typing-engine.ts';

	let { samples }: { samples: Sample[] } = $props();

	// The drawing is as wide as the space it is in (so the labels stay readable on a phone), and a
	// little shorter when narrow. LEFT and the others are the space left round the lines for labels.
	let width = $state(640);
	let W = $derived(Math.max(280, width));
	let H = $derived(W < 500 ? 190 : 220);
	const LEFT = 36;
	const RIGHT = 10;
	const TOP = 14;
	const BOTTOM = 28;

	// The top of the chart: a little above the highest speed, and at least 20
	let top = $derived(Math.max(20, ...samples.map((s) => Math.max(s.wpm, s.raw))) * 1.1);
	const x = (index: number, count: number): number =>
		LEFT + (index / Math.max(1, count - 1)) * (W - LEFT - RIGHT);
	const y = (value: number): number => H - BOTTOM - (value / top) * (H - BOTTOM - TOP);
	function path(key: 'wpm' | 'raw'): string {
		return samples
			.map(
				(sample, i) =>
					`${i === 0 ? 'M' : 'L'}${x(i, samples.length).toFixed(1)},${y(sample[key]).toFixed(1)}`
			)
			.join('');
	}

	// Five lines across, from 0 to the top
	let rules = $derived([0, 1, 2, 3, 4].map((i) => (top / 4) * i));
	// About eight labels along the bottom
	let step = $derived(Math.ceil(samples.length / 8));
	let mistakes = $derived(samples.filter((sample) => sample.errors > 0).length);
</script>

<div bind:clientWidth={width} class="min-w-0 overflow-hidden">
	<svg
		width={W}
		height={H}
		viewBox="0 0 {W} {H}"
		class="block"
		role="img"
		aria-labelledby="chart-title"
	>
		<title id="chart-title">
			Speed for each second of the test, {mistakes === 0
				? 'with no mistakes'
				: `with mistakes in ${mistakes} of the ${samples.length} seconds`}.
		</title>
		{#each rules as value (value)}
			<line
				x1={LEFT}
				x2={W - RIGHT}
				y1={y(value)}
				y2={y(value)}
				class="stroke-muted-foreground/30"
			/>
			<text
				x={LEFT - 6}
				y={y(value) + 4}
				text-anchor="end"
				class="fill-muted-foreground text-[11px]"
			>
				{Math.round(value)}
			</text>
		{/each}
		{#each samples as sample, i (sample.second)}
			{#if i % step === 0}
				<text
					x={x(i, samples.length)}
					y={H - 8}
					text-anchor="middle"
					class="fill-muted-foreground text-[11px]"
				>
					{sample.second}
				</text>
			{/if}
		{/each}
		<path d={path('raw')} fill="none" stroke-width="2" class="stroke-muted-foreground" />
		<path d={path('wpm')} fill="none" stroke-width="3" class="stroke-primary" />
		{#each samples as sample, i (sample.second)}
			{#if sample.errors > 0}
				<text
					x={x(i, samples.length)}
					y={y(Math.max(sample.wpm, sample.raw)) - 8}
					text-anchor="middle"
					class="fill-red-600 text-[14px] dark:fill-red-400"
				>
					✖
				</text>
			{/if}
		{/each}
	</svg>
</div>

<p
	class="mt-1 flex flex-wrap justify-center gap-x-4 text-xs text-muted-foreground"
	aria-hidden="true"
>
	<span><b class="text-primary">━</b> speed so far</span>
	<span><b>━</b> speed in that second</span>
	<span><b class="text-destructive dark:text-red-400">✖</b> a mistake</span>
</p>

<table class="sr-only">
	<caption>Speed for each second</caption>
	<thead>
		<tr><th>Second</th><th>Speed so far</th><th>Speed in that second</th><th>Mistakes</th></tr>
	</thead>
	<tbody>
		{#each samples as sample (sample.second)}
			<tr>
				<td>{sample.second}</td><td>{sample.wpm}</td><td>{sample.raw}</td><td>{sample.errors}</td>
			</tr>
		{/each}
	</tbody>
</table>
