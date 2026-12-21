<script lang="ts">
	// The terminal simulator with a set of challenges beside it. Lessons can use this too:
	// <TerminalWithChallenges set="first-commands" />. Ticks are kept in the page only, and a challenge
	// stays ticked even if the files change later. A signed-in member's progress is also sent to the
	// site, which checks the commands again itself before giving any terminal achievement (see
	// src/routes/api/terminal-badges/+server.ts); a visitor sends nothing.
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
