<script lang="ts">
	// The main part of a page, and the only part that scrolls: the header and footer stay put (see
	// src/routes/+layout.svelte). SvelteKit only scrolls the whole window back to the top when you
	// go to another page, so we do the same for this box. A jump link (#something) scrolls by itself.
	// Going to another page also slides the new page in, with a thin bar in the colour of the place
	// you are going to sweeping across the top (only if the member's "Sliding panels" motion setting
	// allows it, and only where the browser can do view transitions). Only this box moves: the
	// header, sidebar and footer stay still.
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { motion } from '#lib/motion.svelte.ts';
	import { categoryOf, COLOURS, currentItem, NAV } from '#lib/nav.ts';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	let box = $state<HTMLElement>();
	// The colour class of the sweep bar, and a counter that restarts its animation
	let sweepClass = $state('bg-cat-recent');
	let sweepKey = $state(0);

	onNavigate((navigation) => {
		const newPage = navigation.from?.url.pathname !== navigation.to?.url.pathname;
		if (!newPage || !motion.loaded || !motion.allowed('screens')) return;
		const item = currentItem(
			NAV,
			navigation.to?.route.id ?? null,
			navigation.to?.url.searchParams.get('new') ?? null
		);
		const category = item ? categoryOf(item.id) : undefined;
		sweepClass = category ? COLOURS[category.colour].fill : 'bg-cat-recent';
		sweepKey += 1;
		if (!document.startViewTransition) return;
		return new Promise((done) => {
			document.startViewTransition(async () => {
				done();
				await navigation.complete;
			});
		});
	});

	afterNavigate((navigation) => {
		const newPage = navigation.from?.url.pathname !== navigation.to?.url.pathname;
		if (box && newPage && !navigation.to?.url.hash) box.scrollTop = 0;
	});
</script>

<!-- `relative` keeps hidden helper elements (such as the avatar radio buttons) inside this box,
     so they can't make the whole window scroll. When printing, the box stops scrolling so nothing is cut off. -->
<main
	id="content"
	bind:this={box}
	class="relative flex min-h-0 flex-1 scroll-pt-4 flex-col overflow-y-auto print:overflow-visible"
>
	{#key sweepKey}
		{#if sweepKey > 0}
			<div class="pointer-events-none sticky top-0 z-10 h-0 print:hidden" aria-hidden="true">
				<div class="page-sweep h-1 {sweepClass}"></div>
			</div>
		{/if}
	{/key}
	{@render children()}
</main>
