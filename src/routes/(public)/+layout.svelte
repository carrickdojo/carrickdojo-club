<script lang="ts">
	// The frame for the public pages: just the scrolling main part. These pages are built in advance
	// and shared by everyone, so they can't know who is signed in (the header asks the site, see
	// Header.svelte).
	import ScrollMain from '#lib/components/ScrollMain.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<ScrollMain>
	{@render children()}
</ScrollMain>
