<script lang="ts">
	// A small chessboard, for the Dither tool (the icon set has no dither icon). It takes the colour
	// of the text around it, like the other icons.
	let { class: className = '' }: { class?: string } = $props();
</script>

<svg
	class={className}
	viewBox="0 0 24 24"
	fill="currentColor"
	aria-hidden="true"
	xmlns="http://www.w3.org/2000/svg"
>
	<rect x="3" y="3" width="4.5" height="4.5" />
	<rect x="12" y="3" width="4.5" height="4.5" />
	<rect x="7.5" y="7.5" width="4.5" height="4.5" />
	<rect x="16.5" y="7.5" width="4.5" height="4.5" />
	<rect x="3" y="12" width="4.5" height="4.5" />
	<rect x="12" y="12" width="4.5" height="4.5" />
	<rect x="7.5" y="16.5" width="4.5" height="4.5" />
	<rect x="16.5" y="16.5" width="4.5" height="4.5" />
</svg>
