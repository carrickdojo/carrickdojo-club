<script lang="ts">
	// The outcome map for My stats: one small square for every outcome, grouped by topic. The squares
	// pop in one after another (and the covered ones pulse once) as the map scrolls into view. A covered
	// one is filled in its strand's colour and has a tick, a not-yet one is an outline, and every one
	// shows its number as text, so colour is never the only thing that says it. Pressing one ticks and
	// shows what the outcome is and what covers it, or which achievement would cover it, which also makes
	// the map the list of gaps. With movement off the squares are simply there.
	import { resolve } from '$app/paths';
	import { findAchievement } from '#lib/achievements.ts';
	import AchievementIcon from '#lib/components/AchievementIcon.svelte';
	import { loadMotion } from '#lib/animate.ts';
	import { Grow } from '#lib/grow.svelte.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { achievementsFor, heldAchievements } from '#lib/stats.ts';
	import type { OutcomeStat, TopicStat } from '#lib/stats.ts';
	import { styleOf } from '#lib/stats-style.ts';

	let { topics }: { topics: TopicStat[] } = $props();

	// Seconds between one square starting to pop and the next
	const GAP = 0.03;
	const POP = 0.4;
	const PULSE = 0.35;
	const count = $derived(topics.reduce((sum, topic) => sum + topic.outcomes.length, 0));
	const grow = new Grow({ seconds: 2.4, delay: 0.15 });
	// How many seconds into the pop-in we are (the Grow runs 0 to 1 over a fixed time, so this is
	// stretched to the length the squares need)
	const clock = $derived(grow.amount * (count * GAP + POP + PULSE));

	// 0 to 1 and a little over: a pop that overshoots, then settles
	const back = (p: number): number => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
	const clamp = (value: number): number => Math.min(1, Math.max(0, value));

	function look(index: number, covered: boolean): { opacity: number; scale: number } {
		const p = clamp((clock - index * GAP) / POP);
		const q = clamp((clock - index * GAP - POP) / PULSE);
		const pulse = covered ? Math.sin(q * Math.PI) * 0.18 : 0;
		return { opacity: clamp(p * 2), scale: 0.4 + 0.6 * back(p) + pulse };
	}

	let chosen = $state<string>();
	const picked = $derived(
		topics.flatMap((topic) => topic.outcomes).find((item) => item.outcome.ref === chosen)
	);
	const held = $derived(heldAchievements(topics));
	let panel: HTMLElement | undefined = $state();

	function choose(item: OutcomeStat) {
		chosen = chosen === item.outcome.ref ? undefined : item.outcome.ref;
		sound.play('stats', 'pop-small', 0.6);
	}

	// The panel slides up a little each time a different outcome is picked
	$effect(() => {
		if (!picked || !panel || !motion.loaded || !motion.allowed('stats')) return;
		const node = panel;
		void loadMotion().then(({ animate }) =>
			animate(node, { opacity: [0, 1], y: [10, 0] }, { duration: 0.25, ease: 'easeOut' })
		);
	});

	const dateOf = (iso: string): string => {
		const date = new Date(iso);
		return Number.isNaN(date.getTime())
			? ''
			: date.toLocaleDateString('en-IE', {
					day: 'numeric',
					month: 'long',
					year: 'numeric',
					timeZone: 'Europe/Dublin'
				});
	};

	// The title of what covers an outcome, and when
	function coveredBy(item: OutcomeStat): { title: string; when: string }[] {
		return item.evidence.map((e) => ({
			title:
				e.source === 'achievement'
					? (findAchievement(e.sourceId)?.title ?? e.sourceId)
					: e.sourceId,
			when: dateOf(e.earnedAt)
		}));
	}

	// The place of each outcome in the whole map, for the order the squares pop in
	const order = $derived(
		new Map(
			topics.flatMap((topic) => topic.outcomes).map((item, place) => [item.outcome.ref, place])
		)
	);
</script>

<ul
	class="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"
	aria-label="How to read the map"
>
	<li class="flex items-center gap-2">
		<span
			class="rounded border-2 border-sky-400 bg-sky-400 px-2 py-0.5 font-bold text-black tabular-nums"
			aria-hidden="true"
		>
			✓ 1.1
		</span>
		Covered
	</li>
	<li class="flex items-center gap-2">
		<span
			class="rounded border-2 border-muted-foreground/50 px-2 py-0.5 text-muted-foreground tabular-nums"
			aria-hidden="true"
		>
			1.2
		</span>
		Not covered yet
	</li>
	<li class="text-muted-foreground">Press any square to find out more.</li>
</ul>

<div use:grow.watch class="space-y-4">
	{#each topics as topic (topic.topic.id)}
		{@const style = styleOf(topic.topic.strand)}
		<div>
			<h3 class="mb-1 text-sm font-semibold {style.text}">{topic.topic.title}</h3>
			<ul class="flex flex-wrap gap-1.5">
				{#each topic.outcomes as item (item.outcome.ref)}
					{@const fx = look(order.get(item.outcome.ref) ?? 0, item.covered)}
					<li style:opacity={fx.opacity} style:transform="scale({fx.scale})">
						<button
							type="button"
							aria-pressed={chosen === item.outcome.ref}
							aria-label="{item.outcome.id}, {item.outcome.text}, {item.covered
								? 'covered'
								: 'not covered yet'}"
							onclick={() => choose(item)}
							class="min-h-11 min-w-12 rounded border-2 px-2 py-1 text-sm tabular-nums transition-colors focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary {item.covered
								? `${style.cell} font-bold`
								: 'border-muted-foreground/50 text-muted-foreground hover:border-foreground hover:text-foreground'} {chosen ===
							item.outcome.ref
								? 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
								: ''}"
						>
							{item.covered ? '✓ ' : ''}{item.outcome.id}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</div>

<div
	class="mt-5 min-h-24 rounded-lg border-2 p-4 {picked
		? `${styleOf(picked.outcome.strand).border} ${styleOf(picked.outcome.strand).tint}`
		: 'border-muted-foreground/30'}"
	aria-live="polite"
>
	{#if picked}
		<div bind:this={panel}>
			<p class="text-lg font-semibold">
				<span class="tabular-nums {styleOf(picked.outcome.strand).text}">{picked.outcome.id}</span>
				{picked.outcome.text}
			</p>
			{#if picked.covered}
				<p class="mt-1 font-semibold {styleOf(picked.outcome.strand).text}">✓ Covered</p>
				<ul class="mt-1 text-sm">
					{#each coveredBy(picked) as by (by.title)}
						<li>{by.title}{by.when ? `, earned ${by.when}` : ''}</li>
					{/each}
				</ul>
			{:else}
				<p class="mt-1 text-muted-foreground">Not covered yet.</p>
				{#each achievementsFor(picked.outcome.ref, held) as achievement (achievement.id)}
					<p class="mt-2 flex items-center gap-2 text-sm">
						<AchievementIcon name={achievement.icon} class="size-5 shrink-0" />
						<span>
							Earn <a href={resolve('/(member)/mise/achievements')} class="font-semibold underline">
								{achievement.title}
							</a> to cover this.
						</span>
					</p>
				{:else}
					<p class="mt-2 text-sm text-muted-foreground">
						No achievement covers this one yet. More are on the way.
					</p>
				{/each}
			{/if}
		</div>
	{:else}
		<p class="text-muted-foreground">Pick an outcome to see what it means and what covers it.</p>
	{/if}
</div>
