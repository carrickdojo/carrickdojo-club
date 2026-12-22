<script lang="ts">
	// Five little bars that bounce while a sound plays, like a music player's level meter. When the
	// person has turned movement off (My look, Motion), the bars stay still at different heights.
	import { motion } from '#lib/motion.svelte.ts';

	let { active = false, class: className = 'h-8' }: { active?: boolean; class?: string } = $props();
	const bars = [0.5, 0.9, 0.65, 1, 0.4];
	const moving = $derived(active && motion.allowed('screens'));
</script>

<span class="flex items-end gap-1 {className}" aria-hidden="true">
	{#each bars as height, index (index)}
		<span
			class="eq-bar w-1.5 rounded-full bg-primary {active ? 'opacity-100' : 'opacity-40'}"
			class:eq-moving={moving}
			style:height="{height * 100}%"
			style:animation-delay="{index * 0.13}s"
		></span>
	{/each}
</span>

<style>
	.eq-bar {
		transition: opacity 0.3s;
	}
	.eq-moving {
		animation: eq-bounce 0.7s ease-in-out infinite alternate;
	}
	@keyframes eq-bounce {
		from {
			transform: scaleY(0.25);
		}
		to {
			transform: scaleY(1);
		}
	}
	.eq-bar {
		transform-origin: bottom;
	}
</style>
