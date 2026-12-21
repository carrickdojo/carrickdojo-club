<script lang="ts">
	// The standard frame for a page: the one place that decides how wide a page is and how much
	// space is round it. Pages use this and never add their own `mx-auto` or `max-w-…`.
	//   full     (default) fills the width available, up to the site's widest (`max-w-page`, 1800px,
	//            set in layout.css). For nearly everything: tools, lists, grids, dashboards.
	//   narrow   a forms column (sign in, account settings), about 36rem.
	//   reading  a column for long text, about 65 characters. Content pages (the `prose` ones) set
	//            this for themselves, so you rarely need it.
	// Text inside a full width page still keeps a readable measure with `max-w-prose` on the text.
	import type { Snippet } from 'svelte';

	let {
		width = 'full',
		padded = true,
		class: extra = '',
		children
	}: {
		width?: 'full' | 'narrow' | 'reading';
		// False for a page that sets its own padding (such as a small panel)
		padded?: boolean;
		class?: string;
		children: Snippet;
	} = $props();

	const widths = { full: 'max-w-page', narrow: 'max-w-xl', reading: 'max-w-prose' } as const;
</script>

<div class="mx-auto w-full {widths[width]} {padded ? 'p-4 sm:p-6' : ''} {extra}">
	{@render children()}
</div>
