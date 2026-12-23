<script lang="ts">
	import { Menubar as MenubarPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: MenubarPrimitive.TriggerProps = $props();
</script>

<MenubarPrimitive.Trigger
	bind:ref
	data-slot="menubar-trigger"
	class={cn(
		"flex h-8 items-center rounded-lg px-3 text-sm font-semibold outline-none select-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50 data-[state=open]:bg-muted",
		className
	)}
	{...restProps}
/>
