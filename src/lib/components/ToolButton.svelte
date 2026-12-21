<script lang="ts">
	// An icon button for a tool, with its name (and key) in a tooltip, and its explanation in the
	// tool's help line when help mode is on. Used by the pixel art tool. The name is also the
	// accessible label, because an icon alone says nothing to a screen reader.
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { helpAttrs } from '#lib/help.svelte.ts';
	import type { Snippet } from 'svelte';

	let {
		label,
		shortcut,
		help,
		active,
		disabled = false,
		side = 'bottom',
		onclick,
		children
	}: {
		label: string;
		// The key that picks this tool, such as "B"
		shortcut?: string;
		// What it does, for the help line
		help: string;
		// Set for buttons that stay on or off (a tool that is picked, a switch)
		active?: boolean;
		disabled?: boolean;
		// Which side the tooltip appears on
		side?: 'top' | 'bottom' | 'left' | 'right';
		onclick: () => void;
		children: Snippet;
	} = $props();

	let name = $derived(shortcut ? `${label} (${shortcut})` : label);
</script>

<!-- The wrapper takes the help handlers, because the tooltip trigger uses the button's own -->
<span class="inline-flex" {...helpAttrs(help)}>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					type="button"
					aria-label={name}
					aria-pressed={active}
					{disabled}
					class="flex size-10 items-center justify-center rounded border transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40 {active
						? 'border-primary bg-primary/20 text-primary'
						: 'border-transparent text-foreground hover:border-muted-foreground/50 hover:text-primary'}"
					{...props}
					onclick={(event: MouseEvent) => {
						(props as { onclick?: (event: MouseEvent) => void }).onclick?.(event);
						onclick();
					}}
				>
					{@render children()}
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content {side}>{name}</Tooltip.Content>
	</Tooltip.Root>
</span>
