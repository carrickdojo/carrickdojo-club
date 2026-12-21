<script lang="ts">
	// The Python challenges: the Python tool on the left and the list of challenges on the right.
	// A member picks a challenge, writes the program, and presses "Check my program". The tool runs
	// the program with the challenge's answers and compares what it prints (see check() in
	// PythonPlayground.svelte). A challenge that passes is ticked, and a signed-in member's tick is
	// saved (POST /api/challenges), which can give the set's achievement. A visitor can try everything
	// but nothing is kept. The code for each challenge is remembered while the page stays open, so
	// moving to another challenge and back does not lose work.
	import { resolve } from '$app/paths';
	import PythonPlayground from '#lib/components/PythonPlayground.svelte';
	import { celebration } from '#lib/celebration.svelte.ts';
	import { findPythonSet, PYTHON_SETS, type PythonChallenge } from '#lib/python-challenges.ts';

	let setId = $state(PYTHON_SETS[0].id);
	let currentId = $state(PYTHON_SETS[0].challenges[0].id);
	// The ids of the finished challenges, for each set
	let done = $state<Record<string, string[]>>({});
	let result = $state<{ ok: boolean; message: string } | undefined>();
	let checking = $state(false);
	let playground = $state<{
		setCode: (text: string) => void;
		getCode: () => string;
		check: (challenge: PythonChallenge) => Promise<{ ok: true } | { ok: false; message: string }>;
	}>();
	// The code last written for each challenge ("set/challenge" is the key)
	const codes: Record<string, string> = {};

	const set = $derived(findPythonSet(setId) ?? PYTHON_SETS[0]);
	const challenge = $derived(set.challenges.find((item) => item.id === currentId));
	const finished = $derived(done[set.id] ?? []);
	const key = (setKey: string, challengeKey: string) => `${setKey}/${challengeKey}`;

	// A signed-in member's ticks from before
	$effect(() => {
		if (!celebration.enabled) return;
		for (const item of PYTHON_SETS) {
			void fetch(`${resolve('/api/challenges')}?set=${item.id}`)
				.then((response) => (response.ok ? response.json() : undefined))
				.then((answer: { done?: string[] } | undefined) => {
					if (answer?.done)
						done[item.id] = [...new Set([...(done[item.id] ?? []), ...answer.done])];
				})
				.catch(() => {});
		}
	});

	// Moves to a challenge: remembers the code written so far and puts in the new one's code
	function choose(newSet: string, newChallenge: string): void {
		const next = findPythonSet(newSet)?.challenges.find((item) => item.id === newChallenge);
		if (!next || !playground) return;
		codes[key(setId, currentId)] = playground.getCode();
		setId = newSet;
		currentId = newChallenge;
		result = undefined;
		playground.setCode(codes[key(newSet, newChallenge)] ?? next.starter);
	}

	function chooseSet(newSet: string): void {
		const first = findPythonSet(newSet)?.challenges[0];
		if (first) choose(newSet, first.id);
	}

	function startAgain(): void {
		if (!challenge || !playground) return;
		if (
			playground.getCode() !== challenge.starter &&
			!confirm('Put the starting program back? Your changes will be lost.')
		)
			return;
		playground.setCode(challenge.starter);
		result = undefined;
	}

	async function checkIt(): Promise<void> {
		if (!challenge || !playground || checking) return;
		const mine = { set: set.id, challenge: challenge.id };
		checking = true;
		result = undefined;
		try {
			const outcome = await playground.check(challenge);
			// The member may have moved to another challenge while it was checking
			if (mine.set !== setId || mine.challenge !== currentId) return;
			if (!outcome.ok) {
				result = { ok: false, message: outcome.message };
				return;
			}
			result = { ok: true, message: 'It works! Well done, ninja.' };
			if (!(done[mine.set] ?? []).includes(mine.challenge))
				done[mine.set] = [...(done[mine.set] ?? []), mine.challenge];
			if (celebration.enabled) {
				const response = await fetch(resolve('/api/challenges'), {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(mine)
				}).catch(() => undefined);
				if (!response?.ok)
					result = { ok: true, message: 'It works! (It could not be saved this time.)' };
				void celebration.refresh();
			}
		} finally {
			checking = false;
		}
	}

	// The next challenge in this set that is not done, to point the member on
	const next = $derived(set.challenges.find((item) => !finished.includes(item.id)));
	const setFinished = $derived(set.challenges.every((item) => finished.includes(item.id)));

	const tabClass = (active: boolean) =>
		`rounded border px-3 py-1.5 text-sm font-semibold ${active ? 'border-primary bg-primary/10' : 'border-muted-foreground/50 hover:border-primary'}`;
</script>

<div class="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
	<PythonPlayground
		bind:this={playground}
		initial={{ code: PYTHON_SETS[0].challenges[0].starter }}
		readonly={false}
		standalone
		layout="stacked"
	/>

	<section aria-labelledby="python-challenges-title" class="rounded-xl border border-slate-700 p-4">
		<h2 id="python-challenges-title" class="mb-2 text-lg font-semibold">🐍 Challenges</h2>

		<div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Sets of challenges">
			{#each PYTHON_SETS as item (item.id)}
				<button
					type="button"
					class={tabClass(item.id === set.id)}
					aria-pressed={item.id === set.id}
					onclick={() => chooseSet(item.id)}
				>
					{item.icon}
					{item.title}
					<span class="font-normal">({(done[item.id] ?? []).length}/{item.challenges.length})</span>
				</button>
			{/each}
		</div>

		<p class="mb-3 text-sm">{set.intro}</p>
		<p class="mb-3 text-sm font-semibold" role="status">
			{#if setFinished}
				🏆 All {set.challenges.length} done. Well done, ninja!
			{:else}
				{finished.length} of {set.challenges.length} done
			{/if}
		</p>
		{#if !celebration.enabled}
			<p class="mb-3 text-sm text-muted-foreground">
				Sign in to keep your ticks and earn the badges.
			</p>
		{/if}

		<ol class="space-y-2">
			{#each set.challenges as item (item.id)}
				{@const complete = finished.includes(item.id)}
				{@const open = item.id === currentId}
				<li>
					<button
						type="button"
						class="flex w-full items-start gap-2 rounded px-1 py-1 text-left hover:bg-muted {open
							? 'font-semibold'
							: ''}"
						aria-current={open ? 'true' : undefined}
						onclick={() => choose(set.id, item.id)}
					>
						<span aria-hidden="true">{complete ? '✅' : '⬜'}</span>
						<span class={complete ? 'opacity-70' : ''}>
							<span class="sr-only">{complete ? 'Done: ' : 'To do: '}</span>{item.title}
						</span>
					</button>
					{#if open}
						<div class="mt-2 ml-7 space-y-3 text-sm">
							<p class="whitespace-pre-wrap">{item.task}</p>
							<details>
								<summary class="cursor-pointer">💡 Hint</summary>
								<p class="mt-1">{item.hint}</p>
							</details>
							<div class="flex flex-wrap gap-2">
								<button
									type="button"
									class="rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
									disabled={checking}
									onclick={checkIt}
								>
									{checking ? 'Checking…' : 'Check my program'}
								</button>
								<button
									type="button"
									class="rounded border border-muted-foreground/50 px-4 py-1.5 font-semibold hover:border-primary"
									onclick={startAgain}
								>
									Start again
								</button>
							</div>
							{#if result}
								<p
									role="status"
									class="rounded border-2 p-2 whitespace-pre-wrap {result.ok
										? 'border-green-600 font-semibold'
										: 'border-destructive'}"
								>
									{result.ok ? '✅ ' : '❌ '}{result.message}
								</p>
								{#if result.ok && next && next.id !== item.id}
									<button
										type="button"
										class="font-semibold underline"
										onclick={() => choose(set.id, next.id)}
									>
										Next: {next.title}
									</button>
								{/if}
							{/if}
						</div>
					{/if}
				</li>
			{/each}
		</ol>
	</section>
</div>
