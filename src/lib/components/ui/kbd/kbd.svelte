<script lang="ts">
	// The shadcn Kbd: a small keycap, for showing a keyboard shortcut ("Space", "Ctrl", "S").
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "#lib/utils.js";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLElement> = $props();
</script>

<kbd
	data-slot="kbd"
	class={cn(
		"inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-b-2 border-muted-foreground/40 bg-muted px-1.5 font-mono text-xs font-semibold text-foreground select-none",
		className
	)}
	{...restProps}
>
	{@render children?.()}
</kbd>
