<script lang="ts">
	// The chart on the typing stats page: the speed of each saved session, oldest to newest, as a line
	// with a dot for each session. It looks like the chart on the results screen (the colours come from
	// the site theme, so day and night both work). For screen readers the picture has a short
	// description and a hidden table with the same numbers. Nothing moves.

	// One saved session: when, what kind of test, and how fast
	let { points }: { points: { when: string; test: string; wpm: number }[] } = $props();

	// The drawing is as wide as the space it is in, and a little shorter when narrow
	let width = $state(640);
	const LEFT = 36;
	const RIGHT = 10;
	const TOP = 12;
	const BOTTOM = 26;
	let W = $derived(Math.max(280, width));
	let H = $derived(W < 500 ? 170 : 200);

	// The top of the chart: a little above the best speed, and at least 20
	let top = $derived(Math.max(20, ...points.map((point) => point.wpm)) * 1.1);
	const x = (index: number): number =>
		LEFT + (index / Math.max(1, points.length - 1)) * (W - LEFT - RIGHT);
	const y = (value: number): number => H - BOTTOM - (value / top) * (H - BOTTOM - TOP);
	let line = $derived(
		points
			.map((point, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(point.wpm).toFixed(1)}`)
			.join('')
	);
	let rules = $derived([0, 1, 2, 3].map((i) => (top / 3) * i));
	// About eight labels along the bottom (the number of the session)
	let labelled = $derived(
		points.map((_, i) => i).filter((i) => i % Math.ceil(points.length / 8) === 0)
	);
</script>

<div bind:clientWidth={width} class="relative min-w-0 overflow-hidden">
	<svg
		width={W}
		height={H}
		viewBox="0 0 {W} {H}"
		class="block"
		role="img"
		aria-labelledby="progress-title"
	>
		<title id="progress-title">
			Speed in each of your last {points.length} saved sessions, from {points[0]?.wpm} to {points[
				points.length - 1
			]?.wpm} words per minute.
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
		{#each labelled as i (i)}
			<text x={x(i)} y={H - 8} text-anchor="middle" class="fill-muted-foreground text-[11px]">
				{i + 1}
			</text>
		{/each}
		<path d={line} fill="none" stroke-width="3" class="stroke-primary" />
		{#each points as point, i (i)}
			<circle cx={x(i)} cy={y(point.wpm)} r="3.5" class="fill-primary" />
		{/each}
	</svg>
	<p class="mt-1 text-center text-xs text-muted-foreground" aria-hidden="true">
		Each dot is a saved session, oldest on the left.
	</p>

	<table class="sr-only">
		<caption>Speed in each saved session, oldest first</caption>
		<thead>
			<tr><th>Session</th><th>Saved</th><th>Test</th><th>Words per minute</th></tr>
		</thead>
		<tbody>
			{#each points as point, i (i)}
				<tr><td>{i + 1}</td><td>{point.when}</td><td>{point.test}</td><td>{point.wpm}</td></tr>
			{/each}
		</tbody>
	</table>
</div>
