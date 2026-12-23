<script lang="ts">
	// A small button that turns the explanations on the knobs on or off (see knob-tips.svelte.ts).
	import { onMount } from 'svelte';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { knobTips } from '#lib/knob-tips.svelte.ts';

	onMount(() => knobTips.init());
</script>

<button
	type="button"
	aria-pressed={knobTips.on}
	title={knobTips.on
		? 'Knob tips are on. Press to turn them off.'
		: 'Knob tips are off. Press to turn them on.'}
	onclick={() => knobTips.set(!knobTips.on)}
	class="inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50 {knobTips.on
		? 'border-primary bg-primary/15'
		: 'border-muted-foreground/40 hover:border-primary hover:bg-muted'}"
>
	<SetIcon name="lightbulb" class="size-4" />
	Tips
</button>
