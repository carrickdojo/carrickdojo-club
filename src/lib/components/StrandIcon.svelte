<script lang="ts">
	// A small picture for each of the three strands on My stats, drawn as lines in the current text
	// colour (a lightbulb, a chip and code brackets). The strand's name is always next to it, so screen
	// readers skip the picture.
	const icons: Record<string, string[]> = {
		'1': [
			'M9 18h6',
			'M10 21h4',
			'M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z'
		],
		'2': [
			'M7 7h10v10H7z',
			'M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
			'M10 10h4v4h-4z'
		],
		'3': ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M14 5l-4 14']
	};

	let { strand, class: className = 'size-7' }: { strand: string; class?: string } = $props();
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
	{#each icons[strand] ?? icons['1'] ?? [] as d (d)}
		<path {d} />
	{/each}
</svg>
