<script lang="ts">
	// One tile of the front page grid. The page is a grid of three columns, and each tile says how
	// much room it takes. To add a row later, add more tiles in +page.svelte.
	//
	// Every tile fades and rises into place, one after another (`order` is its place in the line).
	// Tiles lower down wait until they scroll into view. All of this is plain CSS, and it is switched
	// off for people who asked their computer for less movement.
	import { cn } from '#lib/utils.ts';
	import type { Snippet } from 'svelte';

	let {
		order = 0,
		href,
		label,
		class: className = '',
		children
	}: {
		// Where the tile is in the line, for the delay of its entrance
		order?: number;
		// Makes the whole tile a link
		href?: string;
		// What a screen reader calls a link tile
		label?: string;
		// Tailwind classes for the size (such as 'sm:col-span-2') and colours
		class?: string;
		children: Snippet;
	} = $props();

	// Runs when the tile appears in the browser. A tile that starts below the screen is hidden
	// until it scrolls into view, so its entrance is seen. The tiles in view start straight away,
	// and without JavaScript every tile simply shows.
	let waiting = $state(false);
	function revealOnScroll(node: HTMLElement) {
		if (node.getBoundingClientRect().top <= window.innerHeight) return;
		waiting = true;
		const watcher = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				waiting = false;
				watcher.disconnect();
			},
			{ rootMargin: '0px 0px -10% 0px' }
		);
		watcher.observe(node);
		return { destroy: () => watcher.disconnect() };
	}

	const base =
		'tile relative flex flex-col overflow-hidden rounded-3xl border-2 border-foreground/15 bg-background p-6 shadow-sm';
</script>

{#if href}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- the caller resolved it -->
	<a
		{href}
		data-waiting={waiting}
		aria-label={label}
		use:revealOnScroll
		style:--order={order}
		class={cn(
			base,
			'group transition duration-200 hover:-translate-y-1 hover:border-primary hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0',
			className
		)}
	>
		{@render children()}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<div data-waiting={waiting} use:revealOnScroll style:--order={order} class={cn(base, className)}>
		{@render children()}
	</div>
{/if}

<style>
	.tile {
		animation: tile-in 0.6s ease-out both;
		animation-delay: calc(var(--order) * 90ms);
	}
	/* A tile below the screen waits, invisible, until it scrolls in */
	.tile[data-waiting='true'] {
		opacity: 0;
		animation: none;
	}
	@keyframes tile-in {
		from {
			opacity: 0;
			transform: translateY(1.5rem);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tile,
		.tile[data-waiting='true'] {
			animation: none;
			opacity: 1;
		}
	}
</style>
