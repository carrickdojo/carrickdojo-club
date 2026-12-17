<script lang="ts">
	// The main part of a page, and the only part that scrolls: the header and footer stay put (see
	// src/routes/+layout.svelte). SvelteKit only scrolls the whole window back to the top when you
	// go to another page, so we do the same for this box. A jump link (#something) scrolls by itself.
	import { afterNavigate } from '$app/navigation';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	let box = $state<HTMLElement>();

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
	{@render children()}
</main>
