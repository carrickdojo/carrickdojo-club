<script lang="ts">
	// The eight belts in a row: the ones earned in colour, the first one not yet earned marked as
	// "next", and the rest faded. Used on the profile page and the belts page.
	import { BELTS, type BeltId } from '#lib/belts.ts';
	import Belt from '#lib/components/Belt.svelte';

	// The ids of the belts the member holds (from the server)
	let { belts }: { belts: BeltId[] } = $props();

	let nextBelt = $derived(BELTS.find((belt) => !belts.includes(belt.id))?.id);
</script>

<ul class="grid grid-cols-2 gap-3 sm:grid-cols-4">
	{#each BELTS as belt (belt.id)}
		{@const earned = belts.includes(belt.id)}
		<li class="flex flex-col items-center gap-1 text-sm">
			<Belt hex={belt.hex} state={earned ? 'earned' : belt.id === nextBelt ? 'next' : 'locked'} />
			<span class="font-semibold">{belt.label}</span>
			<span class="text-muted-foreground">
				{earned ? 'Earned' : belt.id === nextBelt ? 'Next' : ''}
			</span>
		</li>
	{/each}
</ul>
