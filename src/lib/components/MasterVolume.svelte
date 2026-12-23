<script lang="ts">
	// The listening volume, next to the player: a mute button and a slider. It is for your speakers only:
	// it is not saved in the song and not in the downloads (the knob called Volume is part of the song).
	import { openOwnMenu } from '#lib/own-menu.svelte.ts';
	import type { MenuEntry } from '#lib/menu.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { Slider } from '#lib/components/ui/slider/index.ts';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';

	let { value = $bindable(80), muted = $bindable(false) }: { value?: number; muted?: boolean } =
		$props();

	// Moving the slider turns the sound back on
	let last = value;
	$effect(() => {
		if (value !== last) {
			last = value;
			muted = false;
		}
	});
	function set(next: number): void {
		value = next;
		muted = false;
	}
	function entries(): MenuEntry[] {
		return [
			{ heading: 'Listening volume' },
			{
				label: muted ? 'Sound on' : 'Mute',
				icon: muted ? 'volume-2' : 'volume-x',
				key: 'Shift+M',
				action: () => (muted = !muted)
			},
			'separator',
			...[100, 75, 50, 25].map((percent): MenuEntry => ({
				label: `${percent}%`,
				icon: !muted && value === percent ? 'check' : undefined,
				action: () => set(percent)
			}))
		];
	}
</script>

<div
	class="flex items-center gap-1.5 rounded-full border-2 border-muted-foreground/30 py-0.5 pr-3 pl-0.5"
	role="group"
	aria-label="Listening volume"
	oncontextmenu={(event) => {
		event.preventDefault();
		openOwnMenu(event.clientX, event.clientY, 'Listening volume', entries());
	}}
	data-tour="volume"
>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					aria-pressed={muted}
					aria-label={muted ? 'Sound on' : 'Mute'}
					onclick={() => (muted = !muted)}
					class="grid size-8 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/50 {muted
						? 'text-destructive'
						: ''}"
				>
					<SetIcon name={muted || value === 0 ? 'volume-x' : 'volume-2'} class="size-4" />
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content class="max-w-60">
			Listening volume: for your speakers only, not saved in the song or the downloads. Right-click
			for quick choices.
		</Tooltip.Content>
	</Tooltip.Root>
	<Slider
		bind:value
		min={0}
		max={100}
		step={1}
		aria-label="Listening volume"
		aria-valuetext={muted ? 'muted' : `${value} percent`}
		class="w-20 {muted ? 'opacity-40' : ''}"
	/>
	<span class="w-8 text-right font-mono text-xs text-muted-foreground tabular-nums">
		{muted ? 'off' : `${value}%`}
	</span>
</div>
