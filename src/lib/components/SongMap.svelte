<script lang="ts">
	// A small picture of the whole song, one thin row for each track, with the clips as coloured
	// blocks, a line where the song is playing and a box around the part the timeline shows. Press it
	// to jump to a bar; Left and Right move one bar. It only shows what is there: the timeline below
	// does the editing.
	let {
		tracks,
		bars,
		current,
		playing,
		viewFrom,
		viewTo,
		onjump
	}: {
		// For each track: its colour and its clips (where they start and how long they are, in steps)
		tracks: { colour: string; clips: { start: number; length: number }[] }[];
		bars: number;
		// The bar the cursor is on, and the place being played (in bars, with a fraction), or -1
		current: number;
		playing: number;
		// The part of the song the timeline shows now, in bars
		viewFrom: number;
		viewTo: number;
		onjump: (bar: number) => void;
	} = $props();

	const STEPS_A_BAR = 16;
	const pct = (steps: number): number => (steps / STEPS_A_BAR / Math.max(1, bars)) * 100;

	function press(event: MouseEvent & { currentTarget: HTMLElement }): void {
		const box = event.currentTarget.getBoundingClientRect();
		if (box.width === 0) return;
		const at = Math.floor(((event.clientX - box.left) / box.width) * bars);
		onjump(Math.max(0, Math.min(bars - 1, at)));
	}
	function key(event: KeyboardEvent): void {
		if (event.key === 'ArrowLeft') onjump(Math.max(0, current - 1));
		else if (event.key === 'ArrowRight') onjump(Math.min(bars - 1, current + 1));
		else return;
		event.preventDefault();
	}
</script>

<button
	type="button"
	aria-label="Song overview. Press to jump to a bar, or use Left and Right to move a bar."
	title="The whole song. Press to jump to a bar."
	onclick={press}
	onkeydown={key}
	class="relative block w-full rounded-lg border border-muted-foreground/25 bg-card p-1 outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
>
	<span class="relative block space-y-0.5">
		{#each tracks as track, index (index)}
			<span class="relative block h-1.5 rounded-sm bg-muted/50">
				{#each track.clips as clip, at (at)}
					<span
						class="absolute inset-y-0 rounded-sm"
						style:left="{pct(clip.start)}%"
						style:width="{pct(clip.length)}%"
						style:background={track.colour}
					></span>
				{/each}
			</span>
		{/each}
		<!-- The part the timeline shows -->
		<span
			aria-hidden="true"
			class="pointer-events-none absolute -inset-y-0.5 rounded-sm border-2 border-primary/70 bg-primary/10"
			style:left="{(viewFrom / Math.max(1, bars)) * 100}%"
			style:width="{(Math.max(0, viewTo - viewFrom) / Math.max(1, bars)) * 100}%"
		></span>
		<!-- The bar the cursor is on -->
		<span
			aria-hidden="true"
			class="pointer-events-none absolute -inset-y-0.5 bg-foreground/15"
			style:left="{(Math.max(0, current) / Math.max(1, bars)) * 100}%"
			style:width="{100 / Math.max(1, bars)}%"
		></span>
		{#if playing >= 0}
			<span
				aria-hidden="true"
				class="pointer-events-none absolute -inset-y-0.5 w-0.5 bg-primary"
				style:left="{(playing / Math.max(1, bars)) * 100}%"
			></span>
		{/if}
	</span>
</button>
