<script lang="ts">
	// Sheet music for the clip being edited, or for the whole song. The notes go to `drawSheet` in
	// `sheet-draw.ts`, which uses the VexFlow library; the library is large, so it is only loaded when
	// this view is first shown. Over the drawing there is a line that moves with the song, the notes
	// that are sounding are coloured, and a click on a bar picks that bar in the editor.
	import { onMount } from 'svelte';
	import {
		drawSheet,
		type SheetLayout,
		type SheetOptions,
		type SheetStaff,
		type VexFlow
	} from '#lib/sheet-draw.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { staffPosition, stepAtX, type Clef } from '#lib/notation.ts';

	let {
		staves,
		description,
		options = {},
		playing,
		tempo = 120,
		onpick,
		onwrite,
		snap = 4
	}: {
		staves: SheetStaff[];
		description: string;
		options?: SheetOptions;
		// The bar (counted from the first bar shown) and step that sound now, if any
		playing?: { bar: number; step: number };
		tempo?: number;
		// A click on a bar: the lane (when the staff has one) and the bar
		onpick?: (lane: number, bar: number) => void;
		// When the staff is for writing: a press on it, as the bar, the step in the bar and the place
		// up or down the staff (see `staffPosition`). Pressing then writes a note and does not pick.
		onwrite?: (hit: { bar: number; step: number; position: number; clef: Clef }) => void;
		// The grid a press is kept to while writing, in steps (4 is a quarter note)
		snap?: number;
	} = $props();

	let holder = $state<HTMLDivElement>();
	let scroller = $state<HTMLDivElement>();
	let width = $state(0);
	let library = $state<VexFlow>();
	let failed = $state(false);
	let layout = $state.raw<SheetLayout>();

	onMount(() => {
		// Load VexFlow, then wait for its music font to be ready so the symbols are drawn properly
		void (async () => {
			try {
				const loaded = await import('vexflow/bravura');
				await document.fonts.ready;
				library = loaded;
			} catch {
				failed = true;
			}
		})();
	});

	// Draw again whenever the notes or the width change. It waits a moment first, so a burst of edits
	// is drawn once.
	$effect(() => {
		const notes = staves;
		const element = holder;
		const loaded = library;
		const wide = width;
		const extras = options;
		if (!loaded || !element || wide < 200) return;
		const timer = setTimeout(() => {
			try {
				layout = drawSheet(loaded, element, notes, wide, extras);
			} catch {
				failed = true;
			}
		}, 150);
		return () => clearTimeout(timer);
	});

	// The moving line: across the notes of the bar that is sounding
	const line = $derived.by(() => {
		const place = playing && layout?.bars[playing.bar];
		if (!playing || !place) return undefined;
		const x = place.noteStart + ((place.noteEnd - place.noteStart) * playing.step) / 16;
		return { x, top: place.top, height: place.bottom - place.top, bar: playing.bar };
	});

	// The notes that sound now are drawn in the colour of the page's accent
	let lit: SVGElement[] = [];
	$effect(() => {
		for (const element of lit) element.classList.remove('sounding');
		lit = [];
		if (!playing || !layout) return;
		for (const note of layout.notes) {
			if (
				note.bar === playing.bar &&
				!note.rest &&
				note.element &&
				playing.step >= note.start &&
				playing.step < note.start + note.length
			) {
				note.element.classList.add('sounding');
				lit.push(note.element);
			}
		}
	});

	// Keep the sounding bar in view
	let seenBar = -1;
	let seenTop = -1;
	let marker = $state<HTMLDivElement>();
	$effect(() => {
		const now = line;
		if (!now || !marker) {
			seenBar = -1;
			return;
		}
		if (now.bar !== seenBar && now.top !== seenTop) {
			marker.scrollIntoView({
				block: 'nearest',
				inline: 'nearest',
				behavior: motion.allowed('screens') ? 'smooth' : 'auto'
			});
		}
		seenBar = now.bar;
		seenTop = now.top;
	});

	function clicked(event: MouseEvent): void {
		if (!layout || !holder || (!onpick && !onwrite)) return;
		const box = holder.getBoundingClientRect();
		const x = event.clientX - box.left;
		const y = event.clientY - box.top;
		const cell = layout.cells.find(
			(one) => x >= one.x && x < one.x + one.width && y >= one.y && y < one.y + one.height
		);
		if (!cell) return;
		if (onwrite) {
			// Where the notes of this bar start across the page (a whole bar's rest is left out: it
			// is drawn in the middle of the bar, which says nothing about a step)
			const anchors = layout.notes
				.filter(
					(note) =>
						note.staff === cell.staff && note.bar === cell.bar && !(note.rest && note.length === 16)
				)
				.map((note) => ({ x: note.x, start: note.start }));
			onwrite({
				bar: cell.bar,
				step: stepAtX(x, anchors, cell.noteStart, cell.noteEnd, snap),
				position: staffPosition(y, cell.lineTop),
				clef: cell.clef
			});
			return;
		}
		const lane = staves[cell.staff]?.lane;
		if (lane !== undefined && onpick) onpick(lane, cell.bar);
	}

	// The drawing as a file, drawn in black on white so it can be printed
	function plainSvg(): string | undefined {
		const svg = holder?.querySelector('svg');
		if (!svg) return undefined;
		const copy = svg.cloneNode(true) as SVGElement;
		copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
		copy.querySelectorAll('.sounding').forEach((one) => one.classList.remove('sounding'));
		const text = new XMLSerializer().serializeToString(copy).replaceAll('currentColor', '#000000');
		const high = svg.getAttribute('height') ?? '400';
		const wide = svg.getAttribute('width') ?? '800';
		return text.replace(
			/(<svg[^>]*>)/,
			`$1<rect width="${wide}" height="${high}" fill="#ffffff"/>`
		);
	}
	function download(): void {
		const text = plainSvg();
		if (!text) return;
		const link = document.createElement('a');
		const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
		link.href = url;
		link.download = 'song-maker-sheet-music.svg';
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
	function print(): void {
		const text = plainSvg();
		if (!text) return;
		const page = window.open('', '_blank');
		if (!page) return;
		page.document.write(
			`<!doctype html><title>Sheet music</title><style>body{margin:0}svg{max-width:100%;height:auto}</style>${text}`
		);
		page.document.close();
		page.focus();
		page.print();
	}
	const tools = $derived(layout !== undefined);
</script>

<div class="sheet space-y-2" bind:clientWidth={width}>
	{#if failed}
		<p role="alert" class="font-semibold text-destructive">
			The sheet music could not be drawn. The rest of Song Maker still works.
		</p>
	{:else if !library}
		<p role="status" class="text-sm text-muted-foreground">Getting the sheet music ready…</p>
	{/if}
	{#if tools}
		<div class="flex flex-wrap items-center gap-1.5">
			<button
				type="button"
				onclick={download}
				class="h-8 rounded-full border-2 border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
			>
				Save as a picture (SVG)
			</button>
			<button
				type="button"
				onclick={print}
				class="h-8 rounded-full border-2 border-muted-foreground/40 px-3 text-xs font-semibold outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-primary/50"
			>
				Print
			</button>
			{#if onpick}
				<span class="text-xs text-muted-foreground">
					Press a bar to pick it in the song. The notes that sound are coloured.
				</span>
			{/if}
		</div>
	{/if}
	<!-- The picture. Screen readers get the description instead of the drawing. -->
	<div bind:this={scroller} class="relative overflow-x-auto">
		<div class="relative" style:width="{width}px">
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<div
				bind:this={holder}
				role="img"
				aria-label={description}
				class={onpick || onwrite ? 'cursor-pointer' : ''}
				onclick={clicked}
			></div>
			{#if line}
				<div
					bind:this={marker}
					aria-hidden="true"
					class="pointer-events-none absolute top-0 left-0 w-0.5 bg-primary"
					style:height="{line.height}px"
					style:top="{line.top}px"
					style:transform="translateX({line.x}px)"
					style:transition={motion.allowed('screens')
						? `transform ${60 / tempo / 4}s linear`
						: 'none'}
				></div>
			{/if}
		</div>
	</div>
</div>

<style>
	/* VexFlow draws some parts in plain black or grey. Draw them in the page's text colour, so the
	   sheet is readable at night too. */
	.sheet :global(svg [fill='black']),
	.sheet :global(svg [fill='#000000']) {
		fill: currentColor;
	}
	.sheet :global(svg [stroke='black']),
	.sheet :global(svg [stroke='#444']),
	.sheet :global(svg [stroke='#000000']) {
		stroke: currentColor;
	}
	/* A note that is sounding now */
	.sheet :global(svg .sounding) {
		color: var(--primary);
	}
</style>
