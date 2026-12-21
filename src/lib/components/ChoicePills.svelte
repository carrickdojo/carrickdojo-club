<script lang="ts">
	// A set of choices shown as round pills, for the account settings (it replaces a dropdown). They
	// are ordinary radio buttons, so they work with the keyboard, with a screen reader and without
	// JavaScript; the chosen pill is filled with the category colour (see `pill` in COLOURS).
	import { COLOURS, type ColourId } from '#lib/nav.ts';

	let {
		name,
		label,
		help,
		options,
		value,
		colour
	}: {
		name: string;
		label: string;
		help?: string;
		options: { id: string; label: string }[];
		value: string;
		colour: ColourId;
	} = $props();
</script>

<fieldset class="space-y-1">
	<legend class="font-semibold">{label}</legend>
	{#if help}<p class="text-sm text-muted-foreground">{help}</p>{/if}
	<div class="flex flex-wrap gap-2 pt-1">
		{#each options as option (option.id)}
			<label
				class="cursor-pointer rounded-full border-2 border-muted-foreground/40 bg-background px-4 py-1.5 text-sm font-semibold transition-transform hover:scale-105 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100 {COLOURS[
					colour
				].pill}"
			>
				<input
					type="radio"
					class="sr-only"
					{name}
					value={option.id}
					checked={value === option.id}
				/>
				{option.label}
			</label>
		{/each}
	</div>
</fieldset>
