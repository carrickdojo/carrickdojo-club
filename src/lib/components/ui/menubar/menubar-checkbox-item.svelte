<script lang="ts">
	import { Menubar as MenubarPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: MenubarPrimitive.CheckboxItemProps = $props();
</script>

<MenubarPrimitive.CheckboxItem
	bind:ref
	data-slot="menubar-checkbox-item"
	class={cn(
		"flex cursor-default items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-40 data-highlighted:bg-primary/15",
		className
	)}
	{...restProps}
/>
