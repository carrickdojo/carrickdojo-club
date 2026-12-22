<script lang="ts">
	import { ToggleGroup as ToggleGroupPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: ToggleGroupPrimitive.ItemProps = $props();
</script>

<ToggleGroupPrimitive.Item
	bind:ref
	data-slot="toggle-group-item"
	class={cn(
		"inline-flex items-center gap-2 rounded-xl border-2 border-muted-foreground/30 px-3 py-2 font-semibold transition-all outline-none hover:border-primary hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/40 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-md",
		className
	)}
	{...restProps}
/>
