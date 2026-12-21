<script lang="ts">
	// The terminal simulator with a set of challenges beside it. Lessons can use this too:
	// <TerminalWithChallenges set="first-commands" />. A challenge stays ticked even if the files
	// change later. A signed-in member's progress is sent to the site, which checks the commands again
	// itself before giving any terminal achievement and saves the ticks (see
	// src/routes/api/terminal-badges/+server.ts), and their saved ticks are loaded when the page opens
	// (GET /api/challenges). A visitor's ticks stay in the page and nothing is sent.
	import { resolve } from '$app/paths';
	import Challenges from '#lib/components/Challenges.svelte';
	import TerminalSimulator from '#lib/components/TerminalSimulator.svelte';
	import { celebration } from '#lib/celebration.svelte.ts';
	import { findSet, tickChallenges } from '#lib/challenges.ts';
	import { newState } from '#lib/terminal-simulator/index.ts';
	import type { TerminalState } from '#lib/terminal-simulator/index.ts';

	let { set: setId }: { set: string } = $props();

	const challengeSet = $derived(findSet(setId));
	let done = $state<string[]>([]);
	// How much progress has been reported, so only new progress is sent
	let reported = 0;
	const startPackages = newState().installed;

	// Progress counts a command, each challenge done, and an installed program
	const progress = (state: TerminalState, finished: number) =>
		(state.history.length > 0 ? 1 : 0) +
		finished * 10 +
		(state.installed.some((name) => !startPackages.includes(name)) ? 100 : 0);

	// A signed-in member's ticks from before, added to what is done on this page already
	$effect(() => {
		if (!celebration.enabled || !challengeSet) return;
		void fetch(`${resolve('/api/challenges')}?set=${challengeSet.id}`)
			.then((response) => (response.ok ? response.json() : undefined))
			.then((answer: { done?: string[] } | undefined) => {
				if (answer?.done) done = [...new Set([...done, ...answer.done])];
			})
			.catch(() => {});
	});

	// Called after every command: ticks off the challenges that are now done, in order
	function check(state: TerminalState) {
		if (!challengeSet) return;
		done = tickChallenges(challengeSet, done, state);
		const now = progress(state, done.length);
		if (now > reported && celebration.enabled) {
			reported = now;
			void fetch(resolve('/api/terminal-badges'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ commands: state.history.slice(-300) })
			})
				.then(() => celebration.refresh())
				.catch(() => {});
		}
	}
</script>

{#if challengeSet}
	<div class="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
		<TerminalSimulator onrun={check} />
		<Challenges set={challengeSet} {done} />
	</div>
{:else}
	<TerminalSimulator />
{/if}
