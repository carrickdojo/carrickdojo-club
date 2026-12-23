<script lang="ts">
	// A small picture of a note instrument, drawn as lines so it takes the colour of the text around it
	// (day or night). Decoration only: the instrument's name is always the button's label. An
	// instrument with no drawing yet shows a music note. See DrumGlyph.svelte for the drums.
	let { id, class: className = 'size-5' }: { id: string; class?: string } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class={className}
>
	{#if id === 'glockenspiel'}
		<path d="M3 20 8 4h8l5 16zM6 14h12M7.5 9h9M4.5 18h15" />
	{:else if id === 'xylophone'}
		<rect x="3" y="4" width="18" height="3" rx="1" />
		<rect x="5" y="9" width="14" height="3" rx="1" />
		<rect x="7" y="14" width="10" height="3" rx="1" />
		<path d="M4 20h16" />
	{:else if id === 'marimba'}
		<rect x="3" y="4" width="18" height="3" rx="1" />
		<path d="M6 7v12m4-12v14m4-14v14m4-14v12" />
	{:else if id === 'kalimba'}
		<rect x="6" y="3" width="12" height="18" rx="3" />
		<path d="M9 6v7m3-7v9m3-9v6" />
		<circle cx="12" cy="18" r="1" />
	{:else if id === 'ocarina'}
		<path d="M3 13c0-4 4-7 9-7s9 3 9 7-4 5-9 5-9-1-9-5zM2 19l3-3" />
		<circle cx="9" cy="12" r=".8" />
		<circle cx="13" cy="11" r=".8" />
		<circle cx="16" cy="13" r=".8" />
	{:else if id === 'harp'}
		<path d="M5 20V5c0-1 1-2 2-2 6 0 11 3 11 8l-7 9zM5 20h8M8 9l4 8M11 6l4 8" />
	{:else if id === 'piano'}
		<rect x="3" y="5" width="18" height="14" rx="2" />
		<path d="M8 5v14M12 5v14M16 5v14M7 5v7M11 5v7M15 5v7" />
	{:else if id === 'upright-piano'}
		<rect x="3" y="3" width="18" height="11" rx="2" />
		<path d="M3 14h18v3H3zM6 17v4m12-4v4M7 8h10" />
	{:else if id === 'harpsichord'}
		<path d="M3 11h18l-3 6H6zM3 11c0-2 2-4 5-4h13M6 17v4m12-4v4M8 14h8" />
	{:else if id === 'pipe-organ'}
		<rect x="3" y="9" width="3" height="11" rx="1.5" />
		<rect x="8" y="4" width="3" height="16" rx="1.5" />
		<rect x="13" y="6" width="3" height="14" rx="1.5" />
		<rect x="18" y="10" width="3" height="10" rx="1.5" />
	{:else if id === 'recorder'}
		<g transform="rotate(-45 12 12)">
			<rect x="9.5" y="1.5" width="5" height="21" rx="2" />
			<path d="M12 8v.01M12 12v.01M12 16v.01" />
		</g>
	{:else if id === 'tenor-sax'}
		<path d="M8 3l2 1 1 12a4 4 0 0 0 8 0v-3M17 13l3-1M10 8h2m-2 4h2" />
	{:else if id === 'harmonica'}
		<rect x="2" y="8" width="20" height="8" rx="2" />
		<path d="M6 8v8m4-8v8m4-8v8m4-8v8" />
	{:else if id === 'vibraphone'}
		<rect x="3" y="4" width="18" height="3" rx="1" />
		<circle cx="7" cy="14" r="2.5" />
		<circle cx="12" cy="14" r="2.5" />
		<circle cx="17" cy="14" r="2.5" />
		<path d="M4 20h16" />
	{:else if id === 'mbira'}
		<rect x="3" y="9" width="18" height="11" rx="2" />
		<path d="M6 4v8m3-10v10m3-9v9m3-10v10m3-8v8" />
	{:else if id === 'strumstick'}
		<ellipse cx="8" cy="16" rx="5" ry="4.5" />
		<path d="M12 12 21 3M19 3h3v3M6 16h4" />
	{:else if id === 'balafon'}
		<path d="M3 5h18M5 5v4m5-4v6m5-4v6m4-6v4" />
		<circle cx="5" cy="12" r="2.2" />
		<circle cx="10" cy="15" r="3" />
		<circle cx="15" cy="15" r="3" />
		<circle cx="19" cy="12" r="2.2" />
	{:else}
		<path d="M9 18V6l10-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm10-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z" />
	{/if}
</svg>
