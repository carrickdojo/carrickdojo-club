<script lang="ts">
	// The shadcn Toggle Group (bits-ui), single choice: a row of buttons where exactly one is on.
	import { ToggleGroup as ToggleGroupPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		value = $bindable(""),
		class: className,
		children,
		"aria-labelledby": labelledBy
	}: {
		ref?: HTMLElement | null;
		value?: string;
		class?: string;
		children?: import("svelte").Snippet;
		"aria-labelledby"?: string;
	} = $props();
</script>

<ToggleGroupPrimitive.Root
	bind:ref
	bind:value
	type="single"
	data-slot="toggle-group"
	class={cn("flex flex-wrap gap-2", className)}
	aria-labelledby={labelledBy}
>
	{@render children?.()}
</ToggleGroupPrimitive.Root>
