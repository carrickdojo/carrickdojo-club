<script lang="ts">
	// A ring for My stats: a circle that draws itself round as it scrolls into view, with the numbers in
	// the middle (counting up) and the name underneath, so the ring is never the only thing that says
	// it. The picture has a short description for screen readers. A full ring, the first time it is seen
	// full in this browser, bursts and plays a fanfare. With movement off it is simply drawn.
	import AchievementBurst from '#lib/components/AchievementBurst.svelte';
	import type { Burster } from '#lib/achievements.ts';
	import { Grow } from '#lib/grow.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { claimCelebration } from '#lib/stats-seen.ts';
	import { styleOf } from '#lib/stats-style.ts';

	let {
		id,
		label,
		covered,
		total,
		delay = 0
	}: { id: string; label: string; covered: number; total: number; delay?: number } = $props();

	const RADIUS = 42;
	const LENGTH = 2 * Math.PI * RADIUS;
	const look = $derived(styleOf(id));
	const complete = $derived(total > 0 && covered === total);
	const titleId = $props.id();
	let burster: Burster | undefined = $state();

	const grow = new Grow({
		seconds: 1.2,
		delay: () => delay,
		done: (moved) => {
			if (!complete || !claimCelebration(`strand:${id}`)) return;
			sound.play('stats', 'fanfare-rare', 0.8);
			if (moved) void burster?.fire(30, 1.4);
		}
	});
	const filled = $derived(total === 0 ? 0 : (covered / total) * LENGTH * grow.amount);
</script>

<figure use:grow.watch class="relative flex flex-col items-center">
	<svg viewBox="0 0 100 100" class="size-32" role="img" aria-labelledby={titleId}>
		<title id={titleId}>{label}: {covered} of {total} outcomes covered</title>
		<circle
			cx="50"
			cy="50"
			r={RADIUS}
			fill="none"
			stroke-width="10"
			class="stroke-muted-foreground/20"
		/>
		<circle
			cx="50"
			cy="50"
			r={RADIUS}
			fill="none"
			stroke-width="10"
			stroke-linecap="round"
			stroke-dasharray="{filled} {LENGTH}"
			transform="rotate(-90 50 50)"
			class={look.stroke}
		/>
		<text
			x="50"
			y="50"
			text-anchor="middle"
			dominant-baseline="central"
			aria-hidden="true"
			class="fill-foreground text-[20px] font-bold"
		>
			{Math.round(covered * grow.amount)}/{total}
		</text>
	</svg>
	<span class="pointer-events-none absolute top-16 left-1/2 size-0">
		<AchievementBurst bind:this={burster} gem={look.fill} />
	</span>
</figure>
