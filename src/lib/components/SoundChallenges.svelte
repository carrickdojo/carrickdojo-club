<script lang="ts">
	// The sound challenges: a sound tool on the left (the effect maker, the sound lab or the beat
	// maker, depending on the set) and the list of challenges on the right. A member picks a challenge, makes the
	// sound and presses "Check my sound". The checks look at the numbers they set (see
	// sound-challenges.ts). A challenge that passes is ticked, and a signed-in member's tick is saved
	// (POST /api/challenges), which can give the set's achievement. A visitor can try everything but
	// nothing is kept. What the member made for each challenge is remembered while the page stays
	// open, so moving to another challenge and back does not lose work.
	import { resolve } from '$app/paths';
	import BeatMaker from '#lib/components/BeatMaker.svelte';
	import SongForge from '#lib/components/SongForge.svelte';
	import SoundLab from '#lib/components/SoundLab.svelte';
	import SoundMaker from '#lib/components/SoundMaker.svelte';
	import { blankPattern, blankTrack, STARTER, type BeatProject } from '#lib/beat.ts';
	import { celebration } from '#lib/celebration.svelte.ts';
	import { blankSong, type SongProject } from '#lib/song.ts';
	import {
		findSoundSet,
		SOUND_SETS,
		soundProblem,
		type SoundChallenge
	} from '#lib/sound-challenges.ts';
	import { DEFAULT_LAB, type LabSettings } from '#lib/sound-lab.ts';
	import { STARTER as EFFECT_STARTER, type EffectParams } from '#lib/sound-effect.ts';

	// Every effect challenge starts from a plain beep that lasts a little over a second, so no
	// challenge is finished before the member has changed something
	const CHALLENGE_START: EffectParams = { ...EFFECT_STARTER.effect, sustain: 0.6, release: 0.6 };

	// Every beat challenge starts from an empty grid, so nothing is finished before the member has
	// switched something on
	const BEAT_START: BeatProject = {
		...STARTER,
		tracks: [blankTrack('xylophone')],
		patterns: [blankPattern(1)]
	};

	// Every song challenge starts from an empty song, so nothing is finished before the member has
	// put something on the timeline
	const SONG_START: SongProject = blankSong();

	let { startSet = SOUND_SETS[0].id }: { startSet?: string } = $props();

	// Only the set the page starts on is needed, so reading `startSet` once is right

	// svelte-ignore state_referenced_locally
	let setId = $state((findSoundSet(startSet) ?? SOUND_SETS[0]).id);
	// svelte-ignore state_referenced_locally
	let currentId = $state(
		findSoundSet(startSet)?.challenges[0].id ?? SOUND_SETS[0].challenges[0].id
	);
	// The ids of the finished challenges, for each set
	let done = $state<Record<string, string[]>>({});
	let result = $state<{ ok: boolean; message: string } | undefined>();
	let checking = $state(false);
	let maker = $state<{ getEffect: () => EffectParams }>();
	let lab = $state<{ getSettings: () => LabSettings }>();
	let beatMaker = $state<{ getBeat: () => BeatProject }>();
	let songForge = $state<{ getSong: () => SongProject }>();
	// What was last made for each challenge ("set/challenge" is the key)
	const made: Record<string, EffectParams | LabSettings | BeatProject | SongProject> = {};

	const set = $derived(findSoundSet(setId) ?? SOUND_SETS[0]);
	const challenge = $derived(set.challenges.find((item) => item.id === currentId));
	const finished = $derived(done[set.id] ?? []);
	const key = (setKey: string, challengeKey: string) => `${setKey}/${challengeKey}`;

	// A signed-in member's ticks from before
	$effect(() => {
		if (!celebration.enabled) return;
		for (const item of SOUND_SETS) {
			void fetch(`${resolve('/api/challenges')}?set=${item.id}`)
				.then((response) => (response.ok ? response.json() : undefined))
				.then((answer: { done?: string[] } | undefined) => {
					if (answer?.done)
						done[item.id] = [...new Set([...(done[item.id] ?? []), ...answer.done])];
				})
				.catch(() => {});
		}
	});

	// What the tool holds now
	function current(): EffectParams | LabSettings | BeatProject | SongProject | undefined {
		if (set.tool === 'effect') return maker?.getEffect();
		if (set.tool === 'song') return songForge?.getSong();
		if (set.tool === 'beat') return beatMaker?.getBeat();
		return lab?.getSettings();
	}

	// Moves to a challenge: remembers what was made so far. The tool is made again for the new one.
	function choose(newSet: string, newChallenge: string): void {
		const mine = current();
		if (mine) made[key(setId, currentId)] = mine;
		setId = newSet;
		currentId = newChallenge;
		result = undefined;
	}

	function chooseSet(newSet: string): void {
		const first = findSoundSet(newSet)?.challenges[0];
		if (first) choose(newSet, first.id);
	}

	// Counts how many times the member has pressed Start again, so the tool is made again from its start
	let again = $state(0);
	function startAgain(): void {
		if (!challenge) return;
		delete made[key(set.id, challenge.id)];
		again++;
		result = undefined;
	}

	async function checkIt(): Promise<void> {
		const mine = current();
		if (!challenge || !mine || checking) return;
		const ticket = { set: set.id, challenge: challenge.id };
		checking = true;
		result = undefined;
		try {
			const problem = soundProblem(
				set.tool === 'effect'
					? { tool: 'effect', effect: mine as EffectParams }
					: set.tool === 'beat'
						? { tool: 'beat', beat: mine as BeatProject }
						: set.tool === 'song'
							? { tool: 'song', song: mine as SongProject }
							: { tool: 'lab', lab: mine as LabSettings },
				challenge
			);
			if (problem) {
				result = { ok: false, message: problem };
				return;
			}
			result = { ok: true, message: 'It works! Well done, ninja.' };
			if (!(done[ticket.set] ?? []).includes(ticket.challenge))
				done[ticket.set] = [...(done[ticket.set] ?? []), ticket.challenge];
			if (celebration.enabled) {
				const response = await fetch(resolve('/api/challenges'), {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(ticket)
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

	// What the tool starts with for the challenge now
	const startEffect = $derived(
		(made[key(setId, currentId)] as EffectParams | undefined) ?? CHALLENGE_START
	);
	const startLab = $derived(
		(made[key(setId, currentId)] as LabSettings | undefined) ?? DEFAULT_LAB
	);

	const startSong = $derived(
		(made[key(setId, currentId)] as SongProject | undefined) ?? SONG_START
	);

	const startBeat = $derived(
		(made[key(setId, currentId)] as BeatProject | undefined) ?? BEAT_START
	);

	const tabClass = (active: boolean) =>
		`rounded border px-3 py-1.5 text-sm font-semibold ${active ? 'border-primary bg-primary/10' : 'border-muted-foreground/50 hover:border-primary'}`;
	const titleOf = (item: SoundChallenge) => item.title;
</script>

<div class="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
	<div class="min-w-0">
		<!-- The tool is made again for each challenge, starting from what was made there before -->
		{#key `${key(setId, currentId)}/${again}`}
			{#if set.tool === 'effect'}
				<SoundMaker
					bind:this={maker}
					initial={{ effect: startEffect }}
					readonly={false}
					standalone
					title={titleOf(challenge ?? set.challenges[0])}
				/>
			{:else if set.tool === 'song'}
				<SongForge
					bind:this={songForge}
					initial={startSong}
					readonly={false}
					standalone
					title={titleOf(challenge ?? set.challenges[0])}
				/>
			{:else if set.tool === 'beat'}
				<BeatMaker
					bind:this={beatMaker}
					initial={startBeat}
					readonly={false}
					standalone
					title={titleOf(challenge ?? set.challenges[0])}
				/>
			{:else}
				<SoundLab bind:this={lab} initial={startLab} />
			{/if}
		{/key}
	</div>

	<section
		aria-labelledby="sound-challenges-title"
		class="h-fit rounded-xl border border-muted-foreground/40 p-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto"
	>
		<h2 id="sound-challenges-title" class="mb-2 text-lg font-semibold">🔊 Challenges</h2>

		<div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Sets of challenges">
			{#each SOUND_SETS as item (item.id)}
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

		<p class="mb-2 text-sm">{set.intro}</p>
		<p class="mb-3 text-sm text-muted-foreground">
			Tool for this set: the <strong>
				{set.tool === 'effect' ? 'effect maker' : set.tool === 'beat' ? 'beat maker' : 'sound lab'}
			</strong>, on the left.
		</p>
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
							<p class="rounded bg-muted p-2">
								<strong>Where to look:</strong>
								{item.where}
							</p>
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
									{checking ? 'Checking…' : 'Check my sound'}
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
								{#if result.ok}
									<p class="rounded bg-muted p-2">
										<strong>What you learned:</strong>
										{item.learned}
									</p>
								{/if}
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
