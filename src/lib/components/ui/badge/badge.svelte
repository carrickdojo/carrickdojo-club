<script lang="ts">
	// The shadcn Badge: a small rounded label.
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "#lib/utils.js";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLSpanElement> = $props();
</script>

<span
	data-slot="badge"
	class={cn("inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums", className)}
	{...restProps}
>
	{@render children?.()}
</span>
