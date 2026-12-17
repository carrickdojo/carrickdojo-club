<script lang="ts">
	// Sionna, the CarrickDojo robot. The picture is robot.svg: one SVG whose parts are named
	// groups (data-part="head", "arm-front", and so on, listed in src/lib/mascot/types.ts). It is
	// put straight into the page, instead of used as an image, so the Stage can reach each part and
	// animate it. The file is ours and is not user input, so showing it as HTML is safe.
	import robot from './robot.svg?raw';

	// The Stage gets the <svg> through this
	let { svg = $bindable() }: { svg?: SVGSVGElement } = $props();
	let holder = $state<HTMLElement>();

	$effect(() => {
		svg = holder?.querySelector('svg') ?? undefined;
	});
</script>

<!-- eslint-disable svelte/no-at-html-tags -- robot.svg is our own file, not something a visitor can change -->
<div bind:this={holder} class="robot size-full">
	{@html robot}
</div>

<!-- eslint-enable svelte/no-at-html-tags -->

<style>
	/* The picture may draw outside its box: props such as a flying belt or a big sign */
	.robot :global(svg) {
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	/* At night the eyes glow */
	:global([data-theme='night']) .robot :global([data-part='eyes'] ellipse) {
		fill: #fde047;
		filter: drop-shadow(0 0 6px #fde047);
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='day'])) .robot :global([data-part='eyes'] ellipse) {
			fill: #fde047;
			filter: drop-shadow(0 0 6px #fde047);
		}
	}
</style>
