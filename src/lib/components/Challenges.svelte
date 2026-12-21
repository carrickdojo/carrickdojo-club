<script lang="ts">
	// The list of challenges beside the terminal. It only shows what is done; the checking is done by
	// TerminalWithChallenges.svelte.
	import type { ChallengeSet } from '#lib/challenges.ts';

	let { set, done }: { set: ChallengeSet; done: string[] } = $props();

	const finished = $derived(set.challenges.every((challenge) => done.includes(challenge.id)));
</script>

<section aria-labelledby="challenges-title" class="rounded-xl border border-slate-700 p-4">
	<h2 id="challenges-title" class="mb-1 text-lg font-semibold">{set.icon} {set.title}</h2>
	<p class="mb-3 text-sm">{set.intro}</p>
	<p class="mb-3 text-sm font-semibold" role="status">
		{#if finished}
			🏆 All {set.challenges.length} done. Well done, ninja!
		{:else}
			{done.length} of {set.challenges.length} done
		{/if}
	</p>
	<ol class="space-y-3">
		{#each set.challenges as challenge (challenge.id)}
			{@const complete = done.includes(challenge.id)}
			<li class="flex gap-2">
				<span aria-hidden="true">{complete ? '✅' : '⬜'}</span>
				<div class="min-w-0">
					<p class={complete ? 'line-through opacity-70' : ''}>
						<span class="sr-only">{complete ? 'Done: ' : 'To do: '}</span>{challenge.title}
					</p>
					{#if !complete}
						<details class="text-sm">
							<summary class="cursor-pointer">💡 Hint</summary>
							<p class="mt-1">{challenge.hint}</p>
						</details>
					{/if}
				</div>
			</li>
		{/each}
	</ol>
</section>
