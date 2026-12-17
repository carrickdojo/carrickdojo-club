<script lang="ts">
	// An achievement's picture, drawn as lines in the current text colour. The pictures are listed in
	// src/lib/achievement-icons.js. An unknown name draws a star. The title next to it carries the
	// meaning, so screen readers skip the picture (aria-hidden).
	import { ICONS } from '#lib/achievement-icons.js';

	let { name, class: className = 'size-6' }: { name: string; class?: string } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	class={className}
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#each ICONS[name] ?? ICONS.star as d (d)}
		<path {d} />
	{/each}
</svg>
