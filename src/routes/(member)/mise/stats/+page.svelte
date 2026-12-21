<script lang="ts">
	// My stats: the Leaving Certificate Computer Science outcomes you have covered, by strand (rings and
	// cards), by topic (bars) and one by one (the map). It explains itself in plain words, the charts
	// fill as they scroll into view, and everything says its numbers in text too.
	import { resolve } from '$app/paths';
	import AchievementIcon from '#lib/components/AchievementIcon.svelte';
	import CountUp from '#lib/components/CountUp.svelte';
	import OutcomeMap from '#lib/components/OutcomeMap.svelte';
	import StatBar from '#lib/components/StatBar.svelte';
	import StatRing from '#lib/components/StatRing.svelte';
	import StrandIcon from '#lib/components/StrandIcon.svelte';
	import { motion } from '#lib/motion.svelte.ts';
	import { SPEC } from '#lib/outcomes.ts';
	import { closest } from '#lib/stats.ts';
	import { styleOf } from '#lib/stats-style.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();
	const stats = $derived(data.stats);
	const allTopics = $derived(stats.strands.flatMap((strand) => strand.topics));
	const next = $derived(closest(stats));
	const topicCount = $derived(allTopics.length);
	const lift = $derived(
		motion.allowed('stats') ? 'transition-transform hover:-translate-y-0.5' : ''
	);

	const steps = [
		{ title: 'Earn achievements', text: 'Each one can cover one or more outcomes.' },
		{ title: 'Watch it fill', text: 'Covered outcomes fill the rings and bars below.' },
		{ title: 'Press a square', text: 'The map at the bottom explains every outcome.' }
	];
</script>

<svelte:head>
	<title>My stats | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-10">
	<header>
		<h1 class="text-4xl font-bold">My stats</h1>
		<p class="mt-2 text-2xl font-semibold">
			<CountUp value={stats.covered} class="text-primary" /> of {stats.total} outcomes covered
		</p>
		<p class="mt-3 max-w-2xl">
			An <strong>outcome</strong> is one thing the Leaving Certificate Computer Science course says
			a student should be able to do, such as "find warnings and errors in code and fix them". There
			are {stats.total}, in {stats.strands.length} strands and {topicCount} topics. This page shows how
			much of the course the things you have earned here already touch.
		</p>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			Leaving Certificate Alignment: it follows the course ({SPEC.published}, for September 2027).
			It is not exam preparation, and only you can see this page. Not every outcome has an
			achievement yet, so some can't be filled for now. New ones are added over time.
		</p>

		<ol class="mt-5 grid gap-3 sm:grid-cols-3">
			{#each steps as step, place (step.title)}
				<li class="flex gap-3 rounded-lg border border-muted-foreground/30 p-3">
					<span
						class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground"
						aria-hidden="true"
					>
						{place + 1}
					</span>
					<span class="text-sm"><strong class="block">{step.title}</strong>{step.text}</span>
				</li>
			{/each}
		</ol>
	</header>

	{#if next}
		{@const look = styleOf(next.strand)}
		<section
			aria-labelledby="closest"
			class="rounded-xl border-2 p-5 {look.border} {look.tint} {lift}"
		>
			<h2 id="closest" class="flex items-center gap-2 text-xl font-semibold">
				<StrandIcon strand={next.strand} class="size-6 {look.text}" />
				{next.topic.covered > 0 ? 'Closest to filling' : 'A good place to start'}
			</h2>
			<p class="mt-2">
				<strong>{next.topic.topic.title}</strong>: {next.topic.covered} of {next.topic.total} covered,
				{next.left} to go.
				<span class="text-muted-foreground">{next.topic.topic.blurb}</span>
			</p>
			{#if next.achievement}
				<p class="mt-3 flex items-center gap-2">
					<AchievementIcon name={next.achievement.icon} class="size-6 shrink-0" />
					<span>
						Earn
						<a href={resolve('/(member)/mise/achievements')} class="font-semibold underline">
							{next.achievement.title}
						</a>
						to cover another one: {next.achievement.description}
					</span>
				</p>
			{:else}
				<p class="mt-3 text-muted-foreground">
					No achievement covers the rest of this topic yet. More are on the way.
				</p>
			{/if}
		</section>
	{:else}
		<p class="rounded-xl border-2 border-primary p-5 text-xl font-semibold">
			You have covered every outcome. Brilliant!
		</p>
	{/if}

	<section aria-labelledby="strands" class="space-y-6">
		<h2 id="strands" class="text-2xl font-semibold">The three strands</h2>
		{#each stats.strands as strand, place (strand.id)}
			{@const look = styleOf(strand.id)}
			<article class="rounded-xl border-2 p-5 {look.border} {look.tint} {lift}">
				<div class="flex flex-wrap items-center gap-5">
					<StatRing
						id={strand.id}
						label="{strand.id}. {strand.title}"
						covered={strand.covered}
						total={strand.total}
						delay={place * 0.15}
					/>
					<div class="min-w-0 flex-1 basis-64">
						<h3 class="flex items-center gap-2 text-2xl font-bold {look.text}">
							<StrandIcon strand={strand.id} />
							Strand {strand.id}: {strand.title}
						</h3>
						<p class="mt-1">{strand.blurb}</p>
						<p class="mt-1 text-sm text-muted-foreground">
							{strand.covered} of {strand.total} outcomes covered
						</p>
					</div>
				</div>
				<div class="mt-5 space-y-4">
					{#each strand.topics as topic, row (topic.topic.id)}
						<StatBar
							id={topic.topic.id}
							label={topic.topic.title}
							blurb={topic.topic.blurb}
							strand={strand.id}
							covered={topic.covered}
							total={topic.total}
							delay={row * 0.1}
						/>
					{/each}
				</div>
			</article>
		{/each}
	</section>

	<section aria-labelledby="map">
		<h2 id="map" class="mb-1 text-2xl font-semibold">Every outcome</h2>
		<p class="mb-4 text-sm text-muted-foreground">
			All {stats.total} in one place. The ones you haven't covered yet are your next goals.
		</p>
		<OutcomeMap topics={allTopics} />
	</section>

	<footer>
		<p class="text-sm">
			<a href={resolve('/(member)/mise')} class="underline">Back to your profile</a>
			·
			<a href={resolve('/(member)/mise/achievements')} class="underline">Achievements</a>
		</p>
		<p class="mt-2 text-xs text-muted-foreground">
			Source:
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an outside address -->
			<a href={SPEC.source} rel="noopener noreferrer" class="underline">
				Leaving Certificate Computer Science specification (NCCA)
			</a>. The outcome wording is ours; the numbers are the specification's.
		</p>
	</footer>
</Page>
