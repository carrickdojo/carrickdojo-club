<script lang="ts">
	// Draws one belt as an SVG picture: a band with a knot and two tails. `state` says how to draw it:
	// 'earned' is full colour, 'next' is outlined, and 'locked' is faded. The words next to it carry
	// the meaning, so screen readers skip the picture (aria-hidden).
	let {
		hex,
		state,
		class: className = 'h-8 w-20'
	}: { hex: string; state: 'earned' | 'next' | 'locked'; class?: string } = $props();
</script>

<svg
	viewBox="0 0 100 40"
	class={className}
	aria-hidden="true"
	xmlns="http://www.w3.org/2000/svg"
	opacity={state === 'locked' ? 0.35 : 1}
>
	<g
		fill={state === 'earned' ? hex : 'none'}
		stroke={state === 'earned' ? '#1c1917' : hex === '#f5f5f4' ? '#78716c' : hex}
		stroke-width="3"
		stroke-linejoin="round"
		stroke-dasharray={state === 'next' ? '6 4' : undefined}
	>
		<path d="M44 20L30 36L38 38L50 24Z" />
		<path d="M56 20L70 36L62 38L50 24Z" />
		<rect x="4" y="12" width="92" height="14" rx="3" />
		<rect x="41" y="8" width="18" height="22" rx="4" />
	</g>
</svg>
