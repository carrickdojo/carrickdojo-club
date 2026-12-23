<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// A small picture of a project, for the cards. Pixel art is drawn from its saved picture (the first
	// frame, sharp). A web page is shown as a still, scaled-down view with scripts switched off and
	// no network (an iframe with an empty `sandbox` and a policy that blocks everything but its own
	// styles), so a card can never run anyone's code. Other kinds show an icon.
	import { page } from '$app/state';
	import { localFonts } from '#lib/fonts.ts';
	import { IMAGE_HOST } from '#lib/images.ts';
	import { buildSamples } from '#lib/audio.ts';
	import { unpackPixels } from '#lib/pixel.ts';
	import type { Thumbnail } from '#lib/thumbnail.ts';
	import WaveView from '#lib/components/WaveView.svelte';

	let {
		thumbnail,
		kind,
		class: className = ''
	}: { thumbnail?: Thumbnail; kind: string; class?: string } = $props();

	let canvas = $state<HTMLCanvasElement>();

	// A sound card shows its wave. The numbers are made in the browser, from the saved recipe, so the
	// project list only has to carry the recipe.
	const wave = $derived(thumbnail?.type === 'sound' ? buildSamples(thumbnail.effect) : undefined);

	$effect(() => {
		if (thumbnail?.type !== 'pixel' || !canvas) return;
		const context = canvas.getContext('2d');
		const bytes = unpackPixels(thumbnail.pixels);
		if (!context || !bytes) return;
		const image = context.createImageData(thumbnail.w, thumbnail.h);
		bytes.forEach((value, index) => {
			if (value === 0) return;
			const colour = thumbnail.palette[value - 1] ?? '#000000';
			image.data.set(
				[
					parseInt(colour.slice(1, 3), 16),
					parseInt(colour.slice(3, 5), 16),
					parseInt(colour.slice(5, 7), 16),
					255
				],
				index * 4
			);
		});
		context.putImageData(image, 0, 0);
	});

	// The page for a web page thumbnail: the policy first (nothing may load, scripts can't run anyway)
	let srcdoc = $derived(
		thumbnail?.type === 'page'
			? "<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; font-src " +
					page.url.origin +
					'; img-src data: ' +
					IMAGE_HOST +
					'">' +
					`<style>html{overflow:hidden}${localFonts(thumbnail.css, page.url.origin).replace(/<\/style/gi, '')}</style>` +
					thumbnail.html.replace(/<script[\s\S]*?(<\/script>|$)/gi, '')
			: ''
	);
</script>

<div
	class="relative flex aspect-4/3 items-center justify-center overflow-hidden bg-muted-foreground/10 {className}"
>
	{#if thumbnail?.type === 'pixel'}
		<!-- A checkerboard shows through see-through pixels -->
		<canvas
			bind:this={canvas}
			width={thumbnail.w}
			height={thumbnail.h}
			aria-hidden="true"
			class="h-full max-h-full [image-rendering:pixelated]"
			style:aspect-ratio="{thumbnail.w} / {thumbnail.h}"
		></canvas>
	{:else if thumbnail?.type === 'page'}
		<!-- A 1000 by 750 page shrunk to a quarter: what the page looks like, not something to use -->
		<iframe
			title="Preview"
			sandbox=""
			{srcdoc}
			loading="lazy"
			tabindex="-1"
			aria-hidden="true"
			class="pointer-events-none absolute top-0 left-0 h-[750px] w-[1000px] origin-top-left scale-[0.3] border-0 bg-white"
		></iframe>
	{:else if thumbnail?.type === 'beat'}
		<!-- The beat as a small grid of dots: one row for each drum or note, one column for each step -->
		<div class="mx-3 grid gap-px" style:grid-template-columns="repeat(16, minmax(0, 1fr))">
			{#each thumbnail.rows as row, rowIndex (rowIndex)}
				{#each row.split('') as hit, column (column)}
					<span
						class="aspect-square rounded-[1px] {hit === '1'
							? 'bg-primary'
							: 'bg-muted-foreground/20'}"
					></span>
				{/each}
			{/each}
		</div>
	{:else if thumbnail?.type === 'song'}
		<!-- The song as stripes: one row for each lane, a block for each bar that has a clip -->
		<div class="mx-3 w-full space-y-0.5">
			{#each thumbnail.lanes as lane, laneIndex (laneIndex)}
				<div class="flex gap-px">
					{#each lane.split('') as filled, bar (bar)}
						<span
							class="h-2 flex-1 rounded-[1px] {filled === '1'
								? 'bg-primary'
								: 'bg-muted-foreground/20'}"
						></span>
					{/each}
				</div>
			{/each}
		</div>
	{:else if wave}
		<WaveView samples={wave} columns={120} label="" class="mx-3 h-3/5" />
	{:else if kind === 'html'}
		<SetIcon name="file-code" class="size-10 text-muted-foreground" />
	{:else if kind === 'beat' || kind === 'song'}
		<SetIcon name="volume-2" class="size-10 text-muted-foreground" />
	{:else if kind === 'sound'}
		<SetIcon name="volume-2" class="size-10 text-muted-foreground" />
	{:else if kind === 'python'}
		<SetIcon name="terminal" class="size-10 text-muted-foreground" />
	{:else if kind === 'pixel'}
		<SetIcon name="image" class="size-10 text-muted-foreground" />
	{:else}
		<SetIcon name="shapes" class="size-10 text-muted-foreground" />
	{/if}
</div>
