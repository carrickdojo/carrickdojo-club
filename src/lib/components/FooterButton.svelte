<script lang="ts">
	// A small icon button for the footer, with its full name in a tooltip when you point at it. It
	// is a link when it has an `href` (already worked out with resolve() by the caller), and a
	// button when it has an `onclick`. The name is also the accessible label, because the icon
	// alone says nothing to a screen reader.
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { COLOURS, type ColourId } from '#lib/nav.ts';
	import type { Snippet } from 'svelte';

	let {
		label,
		href,
		onclick,
		colour = 'recent',
		round = true,
		children
	}: {
		label: string;
		href?: string;
		onclick?: () => void;
		// The category colour of the round button (see COLOURS in nav.ts)
		colour?: ColourId;
		// False for a button that holds more than an icon (such as the build number)
		round?: boolean;
		children: Snippet;
	} = $props();

	// Shared by links and buttons: a round button in a soft tint of its colour that fills in when
	// pointed at or focused, or for the build number a plain one
	const look = $derived(
		round
			? `flex size-8 items-center justify-center rounded-full ${COLOURS[colour].quiet} transition-[transform,background-color,color] duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100`
			: 'flex flex-col items-center rounded-md p-1.5 text-muted-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary'
	);
</script>

<Tooltip.Root>
	<Tooltip.Trigger>
		{#snippet child({ props })}
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolved it -->
				<a {href} aria-label={label} class={look} {...props}>
					{@render children()}
				</a>
			{:else}
				<!-- The tooltip has a click handler of its own, so run both (ours would be overwritten) -->
				<button
					type="button"
					aria-label={label}
					class={look}
					{...props}
					onclick={(event: MouseEvent) => {
						(props as { onclick?: (event: MouseEvent) => void }).onclick?.(event);
						onclick?.();
					}}
				>
					{@render children()}
				</button>
			{/if}
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content>{label}</Tooltip.Content>
</Tooltip.Root>
