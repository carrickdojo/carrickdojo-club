<script lang="ts">
	// A small icon, drawn as an SVG picture. Every icon is made of lines (a "stroke") in the current
	// text colour, so it changes with the theme and with hover colours. They are for decoration:
	// the words next to them carry the meaning, so screen readers skip them (aria-hidden).

	// Each icon is a list of paths. A path is a recipe for a line, e.g. "M3 11l9-8" means "move to
	// 3,11, then draw to a point 9 across and 8 up". The picture sits on a 24 by 24 grid.
	const icons = {
		home: ['M3 11l9-8 9 8', 'M5 10v10h5v-6h4v6h5V10'],
		docs: ['M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3V4z', 'M8 8h6', 'M8 12h6'],
		courses: ['M2 9l10-5 10 5-10 5-10-5z', 'M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5', 'M22 9v6'],
		signin: ['M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4', 'M10 8l4 4-4 4', 'M14 12H4'],
		signup: [
			'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1',
			'M8.5 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7z',
			'M19 8v6',
			'M16 11h6'
		],
		account: ['M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8z', 'M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1']
	};

	// Which icon to draw, and any extra Tailwind classes, such as its size
	let { name, class: className = 'size-5' }: { name: keyof typeof icons; class?: string } =
		$props();
</script>

<svg
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.75"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class={['shrink-0', className]}
>
	{#each icons[name] as d (d)}
		<path {d} />
	{/each}
</svg>
