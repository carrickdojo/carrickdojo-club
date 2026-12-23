<script lang="ts">
	// The keys for a menu item, shown at its right edge, like "Ctrl+S".
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "#lib/utils.js";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLSpanElement> = $props();
</script>

<span
	data-slot="menubar-shortcut"
	class={cn("ml-auto pl-6 font-mono text-xs text-muted-foreground", className)}
	{...restProps}
>
	{@render children?.()}
</span>
