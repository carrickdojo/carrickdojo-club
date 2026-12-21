<script lang="ts">
	// A number that counts up from 0 when it scrolls into view. The counting is only decoration: a
	// screen reader gets the real number straight away, and with movement off the number is simply
	// there. See `Grow` in src/lib/grow.svelte.ts.
	import { Grow } from '#lib/grow.svelte.ts';

	let { value, class: className = '' }: { value: number; class?: string } = $props();

	const grow = new Grow({ seconds: 1.1 });
</script>

<span use:grow.watch class="tabular-nums {className}">
	<span aria-hidden="true">{Math.round(value * grow.amount)}</span>
	<span class="sr-only">{value}</span>
</span>
