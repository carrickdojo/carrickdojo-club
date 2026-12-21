<script lang="ts">
	// One bar for My stats: a topic's name, what it means in plain words, a bar that fills as it scrolls
	// into view, and the numbers as text ("1 of 5"), so the bar is never the only thing that says it. A
	// topic that is full says "Complete" in words and, the first time it is seen full in this browser,
	// bursts and chimes. The bar is only decoration for a screen reader. With movement off it is simply
	// full to the right amount.
	import AchievementBurst from '#lib/components/AchievementBurst.svelte';
	import type { Burster } from '#lib/achievements.ts';
	import { Grow } from '#lib/grow.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { claimCelebration } from '#lib/stats-seen.ts';
	import { styleOf } from '#lib/stats-style.ts';

	let {
		id,
		label,
		blurb,
		strand,
		covered,
		total,
		delay = 0
	}: {
		id: string;
		label: string;
		blurb: string;
		strand: string;
		covered: number;
		total: number;
		delay?: number;
	} = $props();

	const look = $derived(styleOf(strand));
	const share = $derived(total === 0 ? 0 : (covered / total) * 100);
	const complete = $derived(total > 0 && covered === total);
	let burster: Burster | undefined = $state();

	const grow = new Grow({
		delay: () => delay,
		done: (moved) => {
			if (!complete || !claimCelebration(`topic:${id}`)) return;
			sound.play('stats', 'fanfare-uncommon', 0.8);
			if (moved) void burster?.fire(16);
		}
	});
</script>

<div use:grow.watch>
	<div class="flex items-baseline justify-between gap-3">
		<h4 class="font-semibold">{label}</h4>
		<p class="shrink-0 text-sm tabular-nums">
			{#if complete}<span class="font-bold {look.text}">Complete! </span>{/if}
			<span aria-hidden="true">{Math.round(covered * grow.amount)} of {total}</span>
			<span class="sr-only">{covered} of {total} covered</span>
		</p>
	</div>
	<p class="mb-1.5 text-sm text-muted-foreground">{blurb}</p>
	<span class="relative block h-3.5 rounded-full bg-muted-foreground/20" aria-hidden="true">
		<span class="block h-3.5 rounded-full {look.fill}" style:width="{share * grow.amount}%"></span>
		<span class="absolute top-0 h-3.5 w-0" style:left="{share}%">
			<AchievementBurst bind:this={burster} gem={look.fill} />
		</span>
	</span>
</div>
