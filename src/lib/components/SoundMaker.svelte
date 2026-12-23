<script lang="ts">
	// The sound effect maker: a wave picture, a Play button and sliders that change the sound. Pick a
	// ready-made sound (a coin, a laser...) or press Surprise me, then change the sliders to hear what
	// each one does. The owner of a sound project can save it; anyone it is shared with can play and
	// change it but not save. Save and Download (a WAV file) both keep the same sound that you hear.
	//
	// How it works: the sliders change `recipe` (a list of numbers, see sound-effect.ts). The
	// picture is drawn from the numbers `buildSamples` makes from the recipe (see audio.ts). Play makes
	// the numbers again and plays them. Nothing is sent anywhere until Save.
	import { beforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import Equaliser from '#lib/components/Equaliser.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import Knob from '#lib/components/Knob.svelte';
	import KnobTipsToggle from '#lib/components/KnobTipsToggle.svelte';
	import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Card } from '#lib/components/ui/card/index.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import WaveView from '#lib/components/WaveView.svelte';
	import {
		buildSamples,
		downloadWav,
		playbackGain,
		playSamples,
		SAMPLE_RATE,
		type Playing
	} from '#lib/audio.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import OwnMenu from '#lib/components/OwnMenu.svelte';
	import type { MenuEntry } from '#lib/menu.ts';
	import { ownMenu } from '#lib/own-menu.svelte.ts';
	import {
		CONTROLS,
		DEFAULT_EFFECT,
		effectSeconds,
		GROUPS,
		PRESETS,
		presetEffect,
		SHAPES,
		surprise,
		VOLUME_CONTROL,
		WEB_PAGE_SECONDS,
		type Control,
		type EffectParams,
		type SoundProject
	} from '#lib/sound-effect.ts';

	// `standalone` is for a page that is not a saved project (the sound challenges): no Save button.
	let {
		initial,
		readonly,
		standalone = false,
		title = 'sound'
	}: {
		initial: SoundProject;
		readonly: boolean;
		standalone?: boolean;
		// Used to name the downloaded file
		title?: string;
	} = $props();

	// The recipe now, and the saved one (to know if there are unsaved changes).
	// svelte-ignore: we only want the starting values, so reading `initial` once is right.
	// svelte-ignore state_referenced_locally
	let recipe = $state<EffectParams>({ ...initial.effect });
	// svelte-ignore state_referenced_locally
	let saved = $state(JSON.stringify({ effect: initial.effect }));
	let serialized = $derived(JSON.stringify({ effect: recipe }));
	let dirty = $derived(!readonly && !standalone && serialized !== saved);

	// ---- the picture ----
	// The picture is redrawn a moment after the last change, so dragging a slider stays smooth even
	// for a long sound.
	let samples = $state<Float32Array>(new Float32Array(0));
	$effect(() => {
		const copy = { ...recipe };
		const timer = setTimeout(() => (samples = buildSamples(copy)), 40);
		return () => clearTimeout(timer);
	});
	const seconds = $derived(effectSeconds(recipe));

	// The "volume over time" picture: the four time sliders as a line from silence, up, down to the
	// held volume, along, and back to silence. Every part is shown at its real share of the time.
	const envelope = $derived.by(() => {
		const total = Math.max(0.001, recipe.attack + recipe.decay + recipe.sustain + recipe.release);
		const at = (time: number) => (time / total) * 200;
		const height = (level: number) => 56 - level * 52;
		const held = Math.min(1, recipe.sustainVolume);
		const a = recipe.attack;
		const d = a + recipe.decay;
		const s = d + recipe.sustain;
		return [
			`0,${height(0)}`,
			`${at(a)},${height(1)}`,
			`${at(d)},${height(held)}`,
			`${at(s)},${height(held)}`,
			`200,${height(0)}`
		].join(' ');
	});
	const tooLongForPage = $derived(seconds > WEB_PAGE_SECONDS);

	// ---- playing ----
	let playing = $state<Playing>();
	let playFailed = $state(false);
	// Sound from sliders can surprise people, so playing as a slider is let go is a choice
	let playOnChange = $state(false);

	function play(): void {
		playing?.stop();
		const started = playSamples(buildSamples(recipe), {
			gain: playbackGain(sound.settings.volume)
		});
		playFailed = started === undefined;
		playing = started;
		void started?.ended.then(() => {
			if (playing === started) playing = undefined;
		});
	}

	function stop(): void {
		playing?.stop();
		playing = undefined;
	}

	// The menu for everywhere that has no menu of its own: the browser's menu never shows in the tool
	function toolMenu(): MenuEntry[] {
		return [
			{
				label: playing ? 'Stop' : 'Play',
				icon: playing ? 'square' : 'play',
				action: () => (playing ? stop() : play())
			},
			{ label: 'Undo the last change', icon: 'undo-2', action: undo, off: !before },
			{
				label: 'Back to the starting sound',
				action: () => replaceWith({ ...DEFAULT_EFFECT }),
				off: readonly
			}
		];
	}
	// Plays after a slider is let go, if the box is ticked
	function changed(): void {
		if (playOnChange) play();
	}

	// ---- changing the whole sound, with one step back ----
	let before = $state<EffectParams>();
	function replaceWith(next: EffectParams): void {
		before = { ...recipe };
		Object.assign(recipe, next);
		play();
	}
	function undo(): void {
		if (!before) return;
		Object.assign(recipe, before);
		before = undefined;
	}

	// Public, for the page around (the challenges): read the recipe, or put one in
	export function getEffect(): EffectParams {
		return { ...recipe };
	}
	export function setEffect(next: EffectParams): void {
		Object.assign(recipe, next);
		before = undefined;
	}

	// ---- saving ----
	let saver = $state<{ save: () => void }>();
	function keydown(event: KeyboardEvent): void {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
			event.preventDefault();
			if (!readonly && !standalone) saver?.save();
		}
	}
	// Leaving with unsaved changes asks first, both for links inside the site and for closing the tab
	beforeNavigate(({ cancel }) => {
		if (dirty && !confirm('You have changes that are not saved. Leave without saving?')) cancel();
	});
	onMount(() => () => playing?.stop());

	// ---- the sliders ----
	// How many numbers after the point to show
	const digits = (control: Control): number => (control.step < 0.1 ? 2 : control.step < 1 ? 1 : 0);
	const shown = (control: Control): string =>
		`${recipe[control.id].toFixed(digits(control))}${control.unit ? ` ${control.unit}` : ''}`;

	// A picture for each group of sliders
	const GROUP_EMOJI: Record<string, string> = {
		pitch: '🎵',
		shape: '🌊',
		time: '⏱️',
		extras: '✨'
	};

	const quietButtonClass =
		'inline-flex items-center gap-1.5 rounded border border-muted-foreground/50 px-4 py-1.5 font-semibold hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50';
</script>

<svelte:window
	onkeydown={keydown}
	onbeforeunload={(event: BeforeUnloadEvent) => {
		if (dirty) event.preventDefault();
	}}
/>

{#snippet slider(control: Control)}
	<Knob
		bind:value={recipe[control.id]}
		min={control.min}
		max={control.max}
		step={control.step}
		label={control.label}
		shown={shown(control)}
		help={control.help}
		reset={DEFAULT_EFFECT[control.id]}
		onchange={changed}
	/>
{/snippet}

<Tooltip.Provider delayDuration={200}>
	<div class="space-y-4" use:ownMenu={{ label: 'Sound menu', entries: toolMenu }}>
		<OwnMenu />
		<!-- What this is, in a few plain steps (not shown in the small challenge view) -->
		{#if !standalone}
			<aside class="rounded-xl bg-muted p-3 text-sm">
				<p class="font-semibold">How to make a sound effect</p>
				<ol class="mt-1 list-decimal space-y-0.5 pl-5">
					<li>
						Press <strong>Play</strong>, or pick a ready-made sound under
						<strong>Start from…</strong>.
					</li>
					<li>Move a slider and watch the wave change. Press <strong>Play</strong> to hear it.</li>
					<li>
						Not sure? Press <strong>Surprise me</strong>, then change what you like.
						<strong>Undo</strong>
						takes back the last big change.
					</li>
					<li>Press <strong>Save</strong> to keep it in your project.</li>
				</ol>
			</aside>
		{/if}

		<!-- The buttons and the picture stay in view on a big, tall screen while the sliders are moved -->
		<div
			class="space-y-4 [@media(min-width:1024px)_and_(min-height:800px)]:sticky [@media(min-width:1024px)_and_(min-height:800px)]:top-0 [@media(min-width:1024px)_and_(min-height:800px)]:z-10 [@media(min-width:1024px)_and_(min-height:800px)]:bg-background [@media(min-width:1024px)_and_(min-height:800px)]:py-2"
		>
			<!-- The buttons -->
			<div class="flex flex-wrap items-center gap-2">
				<button
					type="button"
					onclick={play}
					aria-label="Play"
					class="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_0_24px_color-mix(in_oklab,var(--primary)_55%,transparent)] transition-transform outline-none hover:scale-105 focus-visible:ring-4 focus-visible:ring-primary/50 active:scale-95"
				>
					<SetIcon name="play" class="size-7" />
				</button>
				<Equaliser active={playing !== undefined} class="h-9" />
				<button type="button" class={quietButtonClass} disabled={!playing} onclick={stop}>
					<SetIcon name="square" class="size-4" /> Stop
				</button>

				<label class="sr-only" for="sm-preset">Start from a ready-made sound</label>
				<select
					id="sm-preset"
					class="rounded border border-muted-foreground/50 bg-background px-2 py-1.5"
					onchange={(event) => {
						const id = event.currentTarget.value;
						event.currentTarget.value = '';
						if (id) replaceWith(presetEffect(id));
					}}
				>
					<option value="">Start from…</option>
					{#each PRESETS as preset (preset.id)}
						<option value={preset.id}>{preset.label}</option>
					{/each}
				</select>
				<button type="button" class={quietButtonClass} onclick={() => replaceWith(surprise())}>
					<SetIcon name="shuffle" class="size-4" /> Surprise me
				</button>
				<button type="button" class={quietButtonClass} disabled={!before} onclick={undo}>
					<SetIcon name="undo-2" class="size-4" /> Undo
				</button>
				<button
					type="button"
					class={quietButtonClass}
					onclick={() => downloadWav(buildSamples(recipe), title)}
				>
					<SetIcon name="download" class="size-4" /> Download .wav
				</button>

				<span class="ml-auto flex items-center gap-2">
					<KnobTipsToggle />
					{#if readonly}
						<Badge>Read only</Badge>
					{:else if !standalone}
						<SaveButton
							bind:this={saver}
							value={serialized}
							{dirty}
							onsaved={(value: string) => {
								saved = value;
							}}
						/>
					{/if}
				</span>
			</div>

			{#if playFailed}
				<p role="alert" class="font-semibold text-destructive">
					This browser could not play the sound. Try pressing Play again.
				</p>
			{/if}
			{#if sound.settings.volume === 0}
				<p role="status" class="rounded border-2 border-muted-foreground/50 p-2">
					Your sound volume is 0, so you will hear nothing. You can turn it up in
					<a href={resolve('/(member)/account')} class="underline">Account, then Comfort</a>.
				</p>
			{/if}

			<!-- The picture of the sound -->
			<Card class="space-y-1 p-3">
				<section aria-label="The wave" class="space-y-1">
					<WaveView
						{samples}
						label="The sound as a wave. It lasts {seconds.toFixed(2)} seconds."
						class="h-40"
					/>
					<p class="flex flex-wrap items-center justify-between gap-x-4 text-sm" aria-live="polite">
						<span>
							Lasts <strong>{seconds.toFixed(2)} seconds</strong>
							({samples.length.toLocaleString('en-IE')} numbers, {SAMPLE_RATE.toLocaleString(
								'en-IE'
							)} for each second)
						</span>
						{#if tooLongForPage}
							<span class="text-muted-foreground">
								A bit long for a web page. {WEB_PAGE_SECONDS} seconds is plenty for most sounds.
							</span>
						{/if}
					</p>
				</section>
			</Card>
		</div>

		<p class="text-sm text-muted-foreground">
			Reading the picture: left to right is time. A taller wave is louder. Waves packed close
			together mean a higher pitch.
		</p>

		<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
			<label class="flex items-center gap-2">
				<input type="checkbox" bind:checked={playOnChange} />
				Play when I let go of a slider
			</label>
			<div>{@render slider(VOLUME_CONTROL)}</div>
		</div>
		<p class="text-sm text-muted-foreground">
			Sounds can be louder than you expect, so start with your own volume low.
		</p>

		<!-- The sliders, in four groups -->
		<div class="grid gap-4 lg:grid-cols-2">
			{#each GROUPS as group (group.id)}
				<Card class="space-y-3">
					<section aria-labelledby="sm-group-{group.id}" class="space-y-3">
						<div>
							<h2 id="sm-group-{group.id}" class="flex items-center gap-2 text-lg font-bold">
								<span
									aria-hidden="true"
									class="grid size-9 place-items-center rounded-full bg-primary/15"
								>
									{GROUP_EMOJI[group.id] ?? '🎚️'}
								</span>
								{group.label}
							</h2>
							<p class="text-sm text-muted-foreground">{group.help}</p>
						</div>
						{#if group.id === 'shape'}
							<div class="space-y-0.5">
								<label for="sm-shape" class="block font-semibold">Wave shape</label>
								<select
									id="sm-shape"
									bind:value={recipe.shape}
									onchange={changed}
									aria-describedby="sm-shape-help"
									class="w-full rounded border border-muted-foreground/50 bg-background px-2 py-1.5"
								>
									{#each SHAPES as shape (shape.id)}
										<option value={shape.id}>{shape.label}</option>
									{/each}
								</select>
								<p id="sm-shape-help" class="text-sm text-muted-foreground">
									{SHAPES[recipe.shape]?.help ?? SHAPES[0].help}
								</p>
							</div>
						{/if}
						{#if group.id === 'time'}
							<figure class="space-y-1">
								<svg
									viewBox="0 0 200 60"
									role="img"
									aria-label="Volume over time: it rises during fade in, drops during settle, stays level during hold, and falls to silence during fade out."
									class="h-20 w-full rounded bg-muted"
									preserveAspectRatio="none"
								>
									<polyline
										points={envelope}
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										class="text-primary"
										vector-effect="non-scaling-stroke"
									/>
								</svg>
								<figcaption class="text-xs text-muted-foreground">
									Volume over time: Fade in, then Settle, then Hold, then Fade out.
								</figcaption>
							</figure>
						{/if}
						<div class="flex flex-wrap gap-x-2 gap-y-3">
							{#each CONTROLS.filter((control) => control.group === group.id) as control (control.id)}
								{@render slider(control)}
							{/each}
						</div>
					</section>
				</Card>
			{/each}
		</div>

		{#if !readonly && !standalone}
			<p class="text-sm text-muted-foreground">
				Save: Ctrl+S. A saved sound keeps your sliders. Download .wav gives you a sound file for
				your own computer.
			</p>
		{/if}
	</div>
</Tooltip.Provider>
