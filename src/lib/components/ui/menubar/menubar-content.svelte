<script lang="ts">
	import { Menubar as MenubarPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 6,
		align = "start",
		...restProps
	}: MenubarPrimitive.ContentProps = $props();
</script>

<MenubarPrimitive.Portal>
	<MenubarPrimitive.Content
		bind:ref
		data-slot="menubar-content"
		{sideOffset}
		{align}
		class={cn(
			"data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 z-50 max-h-[75vh] min-w-56 origin-(--bits-menubar-content-transform-origin) overflow-y-auto rounded-xl border border-muted-foreground/30 bg-background p-1.5 text-sm text-foreground shadow-xl outline-none",
			className
		)}
		{...restProps}
	/>
</MenubarPrimitive.Portal>
