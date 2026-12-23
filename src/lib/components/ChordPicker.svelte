<script lang="ts">
	// The chord of one bar: a small button that shows the chord (or a plus) and opens a panel to
	// pick it. The panel has the chords that belong to the song's key first, then any note and
	// any kind of chord, so a ninja can build the one they want. Nothing is saved here: the
	// parent decides what to do with the choice.
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import { chordsInKey, parseChord, QUALITIES, ROOTS, type KeyName } from '#lib/chords.ts';

	let {
		value,
		bar,
		songKey,
		readonly,
		width,
		onpick
	}: {
		value: string;
		bar: number;
		songKey: KeyName;
		readonly: boolean;
		// How wide the button is, in pixels (it lines up with the bar under it)
		width: number;
		onpick: (chord: string) => void;
	} = $props();

	const parsed = $derived(parseChord(value));
	// The note and the sound being built in the panel (they start from the chord that is there)
	let root = $state(0);
	let quality = $state('');
	let open = $state(false);
	$effect(() => {
		if (open) {
			root = parsed?.root ?? 0;
			quality = parsed?.quality.id ?? '';
		}
	});
	const built = $derived(`${ROOTS[root]}${quality}`);
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		disabled={readonly}
		aria-label="Chord of bar {bar + 1}: {value === '' ? 'none' : value}"
		style="width: {width}px"
		class="h-6 shrink-0 truncate border-l border-muted-foreground/20 px-0.5 text-center text-[11px] leading-6 font-semibold outline-none select-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 {value ===
		''
			? 'text-muted-foreground/40'
			: 'text-foreground'}"
	>
		{value === '' ? '+' : value}
	</Popover.Trigger>
	<Popover.Content class="w-72">
		<p class="font-semibold">Chord for bar {bar + 1}</p>
		<p class="mt-1 text-xs text-muted-foreground">Chords that belong to the key of {songKey}:</p>
		<div class="mt-1 flex flex-wrap gap-1">
			{#each chordsInKey(songKey) as name (name)}
				<button
					type="button"
					onclick={() => {
						onpick(name);
						open = false;
					}}
					class="h-7 min-w-9 rounded-full border-2 px-2 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 {value ===
					name
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-muted-foreground/40'}"
				>
					{name}
				</button>
			{/each}
		</div>
		<p class="mt-2 text-xs text-muted-foreground">Or build one: pick a note, then how it sounds.</p>
		<div class="mt-1 flex flex-wrap gap-1" role="group" aria-label="Note">
			{#each ROOTS as name, index (name)}
				<button
					type="button"
					aria-pressed={root === index}
					onclick={() => (root = index)}
					class="h-7 min-w-8 rounded-full border-2 px-1.5 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 {root ===
					index
						? 'border-primary bg-primary/20'
						: 'border-muted-foreground/40'}"
				>
					{name}
				</button>
			{/each}
		</div>
		<div class="mt-1 flex flex-wrap gap-1" role="group" aria-label="How it sounds">
			{#each QUALITIES as item (item.id)}
				<button
					type="button"
					aria-pressed={quality === item.id}
					onclick={() => (quality = item.id)}
					class="h-7 rounded-full border-2 px-2 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50 {quality ===
					item.id
						? 'border-primary bg-primary/20'
						: 'border-muted-foreground/40'}"
				>
					{item.label}
				</button>
			{/each}
		</div>
		<div class="mt-2 flex items-center gap-2">
			<button
				type="button"
				onclick={() => {
					onpick(built);
					open = false;
				}}
				class="h-8 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
			>
				Use {built}
			</button>
			<button
				type="button"
				onclick={() => {
					onpick('');
					open = false;
				}}
				class="h-8 rounded-full border-2 border-muted-foreground/40 px-3 text-sm font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
			>
				No chord
			</button>
		</div>
	</Popover.Content>
</Popover.Root>
