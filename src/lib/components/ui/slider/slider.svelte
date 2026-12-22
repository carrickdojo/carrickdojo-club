<script lang="ts">
	// The shadcn Slider (bits-ui): a track, a filled part and a round thumb. Used by the sound tools.
	import { Slider as SliderPrimitive } from "bits-ui";
	import { cn } from "#lib/utils.js";

	let {
		ref = $bindable(null),
		value = $bindable(0),
		class: className,
		id,
		min,
		max,
		step,
		disabled,
		onValueCommit,
		"aria-label": ariaLabel,
		"aria-valuetext": ariaValueText
	}: {
		ref?: HTMLElement | null;
		value?: number;
		class?: string;
		id?: string;
		min?: number;
		max?: number;
		step?: number;
		disabled?: boolean;
		onValueCommit?: () => void;
		"aria-label"?: string;
		"aria-valuetext"?: string;
	} = $props();
</script>

<SliderPrimitive.Root
	bind:ref
	bind:value
	type="single"
	data-slot="slider"
	class={cn("relative flex w-full touch-none items-center py-2 select-none data-disabled:opacity-50", className)}
	{id}
	{min}
	{max}
	{step}
	{disabled}
	onValueCommit={() => onValueCommit?.()}
>
	<span data-slot="slider-track" class="relative h-2 w-full grow overflow-hidden rounded-full bg-muted-foreground/25">
		<SliderPrimitive.Range class="absolute h-full rounded-full bg-primary" />
	</span>
	<SliderPrimitive.Thumb
		index={0}
		aria-label={ariaLabel}
		aria-valuetext={ariaValueText}
		class="block size-5 shrink-0 rounded-full border-2 border-primary bg-background shadow-md transition-transform outline-none hover:scale-110 focus-visible:ring-4 focus-visible:ring-primary/40 active:scale-125"
	/>
</SliderPrimitive.Root>
