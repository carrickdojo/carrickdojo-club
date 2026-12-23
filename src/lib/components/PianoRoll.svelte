<script lang="ts">
	// The piano roll: another way to edit the notes of one bar. Pitch goes up the page and time goes
	// along it, like the step grid, but a note is a block you can move, stretch and select. Under it
	// is a row of bars that show how hard each note is played. It edits the same notes as the step
	// grid, so you can switch between the two at any time.
	import { untrack } from 'svelte';
	import { noteName, type SongNote } from '#lib/song.ts';

	let {
		value,
		onchange,
		steps,
		low,
		high,
		scalePitches,
		readonly = false,
		here = -1,
		defaultVelocity,
		colour,
		canAdd,
		onhear
	}: {
		// The notes of the bar, and what to call with the new notes when they are changed here
		value: SongNote[];
		onchange: (notes: SongNote[]) => void;
		// How many steps there are (16 to a bar): the roll is as wide as the clip
		steps: number;
		// The lowest and highest pitch shown
		low: number;
		high: number;
		// The pitches of the scale, which are shaded
		scalePitches: number[];
		readonly?: boolean;
		// The step that is playing now, or -1
		here?: number;
		defaultVelocity: number;
		colour: string;
		// Asked before a note is added: false when the bar or song is full (it says why itself)
		canAdd: () => boolean;
		// Plays a note so it can be heard as it is placed
		onhear: (pitch: number) => void;
	} = $props();

	// The roll edits its own copy of the notes and hands the changed copy to `onchange`. A change that
	// comes from outside (the grid, another bar) replaces the copy.
	const copyOf = (list: SongNote[]): SongNote[] => list.map((one) => ({ ...one }));
	const same = (a: SongNote[], b: SongNote[]): boolean => JSON.stringify(a) === JSON.stringify(b);
	let notes = $state<SongNote[]>(untrack(() => copyOf(value)));
	$effect(() => {
		const incoming = copyOf(value);
		untrack(() => {
			if (!same($state.snapshot(notes), incoming)) notes = incoming;
		});
	});
	$effect(() => {
		const mine = $state.snapshot(notes);
		untrack(() => {
			if (!same(mine, value)) onchange(mine);
		});
	});

	const STEP_PX = 30;
	const ROW_PX = 20;
	const KEYS_PX = 64;
	const BLACK = [1, 3, 6, 8, 10];

	// The grid: 1 is a sixteenth, 2 an eighth, 3 a dotted eighth, 4 a quarter, 6 a dotted quarter
	const GRIDS = [
		{ steps: 1, label: '1/16' },
		{ steps: 2, label: '1/8' },
		{ steps: 3, label: 'Dotted 1/8' },
		{ steps: 4, label: '1/4' },
		{ steps: 6, label: 'Dotted 1/4' }
	];
	let grid = $state(2);
	let selected = $state<SongNote>();

	const pitches = $derived(
		Array.from({ length: Math.max(1, high - low + 1) }, (_, index) => high - index)
	);
	const inScale = $derived(new Set(scalePitches.map((pitch) => pitch % 12)));
	const rowOf = (pitch: number): number => high - pitch;

	function overlaps(note: SongNote, step: number, length: number, pitch: number): boolean {
		return notes.some(
			(other) =>
				other !== note &&
				other.pitch === pitch &&
				other.step < step + length &&
				step < other.step + other.length
		);
	}
	const sort = (): void => {
		notes.sort((a, b) => a.step - b.step || a.pitch - b.pitch);
	};

	// Press on an empty place: a note of the grid's length starts there
	function addAt(event: PointerEvent, pitch: number): void {
		if (readonly || event.button !== 0) return;
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const raw = Math.floor((event.clientX - box.left) / STEP_PX);
		const step = Math.max(0, Math.min(steps - 1, Math.floor(raw / grid) * grid));
		const length = Math.max(1, Math.min(grid, steps - step));
		if (overlaps({ step, pitch, length, velocity: 0 }, step, length, pitch)) return;
		if (!canAdd()) return;
		const made: SongNote = { step, pitch, length, velocity: defaultVelocity };
		notes.push(made);
		sort();
		selected = notes.find((one) => one.step === step && one.pitch === pitch);
		onhear(pitch);
	}

	// Dragging a note (move) or its right edge (stretch)
	type Drag = {
		note: SongNote;
		mode: 'move' | 'size' | 'velocity';
		x: number;
		y: number;
		step: number;
		pitch: number;
		length: number;
		velocity: number;
		moved: boolean;
	};
	let drag = $state<Drag>();
	function down(event: PointerEvent, note: SongNote, mode: Drag['mode']): void {
		if (event.button !== 0) return;
		event.stopPropagation();
		selected = note;
		if (readonly) return;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		drag = {
			note,
			mode,
			x: event.clientX,
			y: event.clientY,
			step: note.step,
			pitch: note.pitch,
			length: note.length,
			velocity: note.velocity,
			moved: false
		};
	}
	function move(event: PointerEvent): void {
		if (!drag) return;
		const dx = event.clientX - drag.x;
		const dy = event.clientY - drag.y;
		if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
		const note = drag.note;
		if (drag.mode === 'velocity') {
			note.velocity = Math.max(1, Math.min(127, Math.round(drag.velocity - dy * 1.2)));
		} else if (drag.mode === 'size') {
			const length = Math.max(
				1,
				Math.min(steps - note.step, drag.length + Math.round(dx / STEP_PX / grid) * grid)
			);
			if (length !== note.length && !overlaps(note, note.step, length, note.pitch))
				note.length = length;
		} else {
			const step = Math.max(
				0,
				Math.min(steps - note.length, drag.step + Math.round(dx / STEP_PX / grid) * grid)
			);
			const pitch = Math.max(low, Math.min(high, drag.pitch - Math.round(dy / ROW_PX)));
			if (
				(step !== note.step || pitch !== note.pitch) &&
				!overlaps(note, step, note.length, pitch)
			) {
				if (pitch !== note.pitch) onhear(pitch);
				note.step = step;
				note.pitch = pitch;
			}
		}
	}
	function up(): void {
		if (drag?.moved) sort();
		drag = undefined;
	}

	// Keys on a selected note: arrows move it, Shift+left/right changes its length, Delete removes it
	function key(event: KeyboardEvent): void {
		const note = selected;
		if (!note || readonly) return;
		const at = notes.indexOf(note);
		if (at < 0) return;
		let step = note.step;
		let pitch = note.pitch;
		let length = note.length;
		if (event.key === 'Delete' || event.key === 'Backspace') {
			notes.splice(at, 1);
			selected = undefined;
			event.preventDefault();
			return;
		}
		if (event.key === 'ArrowLeft') {
			if (event.shiftKey) length -= grid;
			else step -= grid;
		} else if (event.key === 'ArrowRight') {
			if (event.shiftKey) length += grid;
			else step += grid;
		} else if (event.key === 'ArrowUp') pitch += 1;
		else if (event.key === 'ArrowDown') pitch -= 1;
		else return;
		event.preventDefault();
		length = Math.max(1, Math.min(steps, length));
		step = Math.max(0, Math.min(steps - length, step));
		pitch = Math.max(low, Math.min(high, pitch));
		if (overlaps(note, step, length, pitch)) return;
		if (pitch !== note.pitch) onhear(pitch);
		note.step = step;
		note.pitch = pitch;
		note.length = length;
		sort();
	}
	function remove(): void {
		if (!selected || readonly) return;
		const at = notes.indexOf(selected);
		if (at >= 0) notes.splice(at, 1);
		selected = undefined;
	}
	// A note that is no longer in the bar (the bar was changed) is not selected any more
	$effect(() => {
		if (selected && !notes.includes(selected)) selected = undefined;
	});
	const velocityWords = (velocity: number): string =>
		velocity < 50 ? 'soft' : velocity < 80 ? 'medium soft' : velocity < 105 ? 'medium' : 'loud';
</script>

<div class="space-y-1.5">
	<div class="flex flex-wrap items-center gap-2 text-xs">
		<label class="flex items-center gap-1 font-bold tracking-wide text-muted-foreground uppercase">
			Grid
			<select
				bind:value={grid}
				class="h-8 rounded-full border-2 border-muted-foreground/40 bg-background px-2 text-xs font-semibold text-foreground outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
			>
				{#each GRIDS as one (one.steps)}
					<option value={one.steps}>{one.label}</option>
				{/each}
			</select>
		</label>
		<span class="text-muted-foreground">
			Press an empty place to add a note. Drag a note to move it, or its right edge to stretch it.
			With a note picked: arrows move it, Shift and left or right stretches it, Delete removes it.
		</span>
		{#if selected}
			<span class="font-semibold">
				{noteName(selected.pitch)}, step {selected.step + 1}, {selected.length}
				{selected.length === 1 ? 'step' : 'steps'} long, {velocityWords(selected.velocity)}
			</span>
			<button
				type="button"
				disabled={readonly}
				onclick={remove}
				class="h-8 rounded-full border-2 border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-destructive focus-visible:ring-4 focus-visible:ring-primary/50 disabled:opacity-50"
			>
				Remove note
			</button>
		{/if}
	</div>

	<div class="overflow-x-auto">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
		<div
			role="application"
			aria-label="Piano roll. Arrow keys move the picked note."
			tabindex="0"
			onkeydown={key}
			class="relative rounded-md outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
			style:width="{KEYS_PX + steps * STEP_PX}px"
		>
			<!-- The pitches -->
			{#each pitches as pitch (pitch)}
				{@const black = BLACK.includes(pitch % 12)}
				<div class="flex" style:height="{ROW_PX}px">
					<!-- The keyboard: a white key is the whole width, a black key is shorter. Press a key to hear it. -->
					<span
						class="relative shrink-0 border-b border-muted-foreground/20 bg-background"
						style:width="{KEYS_PX}px"
					>
						<button
							type="button"
							tabindex="-1"
							aria-label="Hear {noteName(pitch)}"
							onclick={() => onhear(pitch)}
							class="absolute inset-y-0 left-0 grid place-items-center rounded-r-sm border-r border-muted-foreground/30 text-[10px] leading-none font-semibold outline-none hover:brightness-125 active:brightness-150 {black
								? 'bg-foreground/85 text-background'
								: 'bg-background'}"
							style:width={black ? '62%' : '100%'}
						>
							{pitch % 12 === 0 || inScale.has(pitch % 12) ? noteName(pitch) : ''}
						</button>
					</span>
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						onpointerdown={(event) => addAt(event, pitch)}
						class="relative border-b border-muted-foreground/15 {inScale.has(pitch % 12)
							? 'bg-primary/10'
							: black
								? 'bg-muted/60'
								: ''}"
						style:width="{steps * STEP_PX}px"
						style:background-image="repeating-linear-gradient(to right, transparent 0, transparent {STEP_PX *
							4 -
							1}px, color-mix(in oklab, var(--muted-foreground) 35%, transparent) {STEP_PX * 4 -
							1}px, color-mix(in oklab, var(--muted-foreground) 35%, transparent) {STEP_PX * 4}px)"
					></div>
				</div>
			{/each}

			<!-- The notes -->
			{#each notes as note (note)}
				{#if note.pitch >= low && note.pitch <= high}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						onpointerdown={(event) => down(event, note, 'move')}
						onpointermove={move}
						onpointerup={up}
						onpointercancel={up}
						class="absolute rounded-sm border-2 {selected === note
							? 'z-10 border-foreground'
							: 'border-foreground/40'} {readonly ? '' : 'cursor-grab'}"
						style:left="{KEYS_PX + note.step * STEP_PX + 1}px"
						style:top="{rowOf(note.pitch) * ROW_PX + 1}px"
						style:width="{note.length * STEP_PX - 2}px"
						style:height="{ROW_PX - 2}px"
						style:background="color-mix(in oklab, {colour}
						{30 + (note.velocity / 127) * 70}%, var(--background))"
					>
						{#if !readonly}
							<!-- svelte-ignore a11y_no_static_element_interactions -->
							<span
								onpointerdown={(event) => down(event, note, 'size')}
								onpointermove={move}
								onpointerup={up}
								onpointercancel={up}
								class="absolute top-0 right-0 h-full w-2 cursor-ew-resize bg-foreground/30"
							></span>
						{/if}
					</div>
				{/if}
			{/each}

			<!-- The moving line -->
			{#if here >= 0}
				<div
					aria-hidden="true"
					class="pointer-events-none absolute top-0 z-20 w-0.5 bg-primary"
					style:left="{KEYS_PX + here * STEP_PX}px"
					style:height="{pitches.length * ROW_PX}px"
				></div>
			{/if}

			<!-- How hard each note is played: drag a bar up or down -->
			<div class="relative mt-1 border-t-2 border-muted-foreground/40" style:height="70px">
				<span
					class="absolute top-1 left-0 text-[10px] font-bold tracking-wide text-muted-foreground uppercase"
				>
					Loudness
				</span>
				{#each notes as note (note)}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div
						onpointerdown={(event) => down(event, note, 'velocity')}
						onpointermove={move}
						onpointerup={up}
						onpointercancel={up}
						title="{noteName(note.pitch)}: {note.velocity}"
						class="absolute bottom-0 rounded-t-sm border-2 {selected === note
							? 'border-foreground'
							: 'border-foreground/30'} {readonly ? '' : 'cursor-ns-resize'}"
						style:left="{KEYS_PX + note.step * STEP_PX + 4}px"
						style:width="{Math.max(6, Math.min(note.length * STEP_PX - 8, 14))}px"
						style:height="{Math.max(4, (note.velocity / 127) * 64)}px"
						style:background={colour}
					></div>
				{/each}
			</div>
		</div>
	</div>
</div>
