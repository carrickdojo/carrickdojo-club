<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 8,
		...restProps
	}: PopoverPrimitive.ContentProps = $props();
</script>

<PopoverPrimitive.Portal>
	<PopoverPrimitive.Content
		bind:ref
		data-slot="popover-content"
		{sideOffset}
		class={cn(
			"z-50 w-80 max-w-[90vw] rounded-2xl border border-muted-foreground/30 bg-background p-4 text-sm text-foreground shadow-xl outline-none",
			className
		)}
		{...restProps}
	/>
</PopoverPrimitive.Portal>
