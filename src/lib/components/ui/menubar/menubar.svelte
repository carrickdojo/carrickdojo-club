<script lang="ts">
	// The shadcn Menubar (bits-ui): a row of menus (File, Edit ...) that open on press and move with the arrow keys.
	import { Menubar as MenubarPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		value = $bindable(""),
		class: className,
		...restProps
	}: MenubarPrimitive.RootProps = $props();
</script>

<MenubarPrimitive.Root
	bind:ref
	bind:value
	data-slot="menubar"
	class={cn("flex flex-wrap items-center gap-1", className)}
	{...restProps}
/>
