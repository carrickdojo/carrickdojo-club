<script lang="ts">
	// Wraps the header. Normally it does nothing (it adds no box of its own). While `hidden` is true
	// the header is taken out of the page and slid off the top of the screen, leaving a thin strip at
	// the edge. Only the strip and the header itself react to the mouse (the empty wrapper ignores it,
	// so the tools under the header can be reached). Pointing at the strip, or tabbing into the header, slides it back.
	import type { Snippet } from 'svelte';

	let { hidden, children }: { hidden: boolean; children: Snippet } = $props();
</script>

<div
	class={hidden ? 'group pointer-events-none fixed inset-x-0 top-0 z-40 print:hidden' : 'contents'}
>
	<div
		class={hidden
			? 'pointer-events-auto -translate-y-[calc(100%-6px)] shadow-lg transition-transform duration-200 group-focus-within:translate-y-0 group-hover:translate-y-0 motion-reduce:transition-none'
			: 'contents'}
	>
		{@render children()}
	</div>
</div>
