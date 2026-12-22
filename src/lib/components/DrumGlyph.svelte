<script lang="ts">
	// A small picture of a drum or percussion instrument, drawn as lines so it takes the colour of the
	// text around it (day or night). Decoration only: the drum's name is always written beside it.
	let { id, class: className = 'size-6' }: { id: string; class?: string } = $props();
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
	{#if id === 'kick'}
		<circle cx="12" cy="12" r="9" />
		<circle cx="12" cy="12" r="4" />
	{:else if id === 'snare'}
		<ellipse cx="12" cy="9" rx="8" ry="3" />
		<path d="M4 9v7c0 1.7 3.6 3 8 3s8-1.3 8-3V9M8 12l1 6m7-6-1 6m-3-5v6" />
	{:else if id === 'hihat-closed'}
		<path d="M3 10l9 2 9-2M3 13l9 2 9-2M12 15v6" />
	{:else if id === 'hihat-open'}
		<path d="M3 6l9 2 9-2M3 15l9 2 9-2M12 8v13" />
	{:else if id === 'clap'}
		<path
			d="M8 14l-3-3a1.5 1.5 0 0 1 2-2l3 3m0 0 2-2a1.5 1.5 0 0 1 2 2l-5 7a4 4 0 0 1-6-5M17 4l1-2m3 4 2-1M15 3l.5-2"
		/>
	{:else if id === 'tambourine'}
		<circle cx="12" cy="12" r="9" />
		<circle cx="12" cy="6" r="1.2" />
		<circle cx="18" cy="12" r="1.2" />
		<circle cx="12" cy="18" r="1.2" />
		<circle cx="6" cy="12" r="1.2" />
	{:else if id === 'cowbell'}
		<path d="M7 5h10l3 14H4zM12 2v3M9 12h6" />
	{:else if id === 'woodblock'}
		<rect x="3" y="7" width="18" height="10" rx="2" />
		<path d="M7 11h10M7 14h10" />
	{:else if id === 'claves'}
		<path d="M4 20 17 7m-3 13L21 13" />
		<circle cx="18" cy="6" r="1" />
	{:else}
		<path d="M9 18V6l10-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm10-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z" />
	{/if}
</svg>
