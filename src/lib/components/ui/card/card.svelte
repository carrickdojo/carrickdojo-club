<script lang="ts">
	// The shadcn Card: a rounded, softly shadowed panel.
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "#lib/utils.js";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div
	data-slot="card"
	class={cn("rounded-2xl border border-muted-foreground/30 bg-card p-4 text-card-foreground shadow-lg", className)}
	{...restProps}
>
	{@render children?.()}
</div>
