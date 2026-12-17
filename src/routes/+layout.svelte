<script lang="ts">
	// What every page shares: the styles, the icon, the skip link, the header on top and the footer
	// below. In between is a row for the page (the (public) and (member) layouts fill it). Only the
	// main part of the page scrolls, so the header and footer stay where they are. The skip link lets
	// keyboard and screen reader users jump past the menu, and only shows when focused.
	import './layout.css';
	import favicon from '#lib/assets/coderdojo-roundel.svg';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import Stage from '#lib/mascot/Stage.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a
	href="#content"
	class="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-bg focus:p-2"
>
	Skip to content
</a>

<!-- When printing, the fixed height is dropped so the whole page prints, not just what fits -->
<div class="flex h-dvh flex-col print:block print:h-auto">
	<Header accounts={data.accounts} />
	<div class="flex min-h-0 flex-1 print:block">
		{@render children()}
	</div>
	<!-- Sionna the robot runs along the top edge of the footer. It takes no room. -->
	<Stage />
	<Footer privacy={data.footer.privacy} about={data.footer.about} />
</div>
