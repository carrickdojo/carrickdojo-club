<script lang="ts">
	// The sound lab: a plain tone you can SEE and change. A big picture shows a short stretch of the
	// wave; the sliders change its pitch (waves each second), volume (how tall the waves are) and
	// speed (how fast it is played), and the picture changes as you move them. Press Play to hear it.
	// Pitch, volume and speed are the three things that make one sound different from another, and
	// this is where you can watch each one change the wave. Nothing is saved or sent anywhere.
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import OwnMenu from '#lib/components/OwnMenu.svelte';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import type { MenuEntry } from '#lib/menu.ts';
	import { ownMenu } from '#lib/own-menu.svelte.ts';
	import WaveView from '#lib/components/WaveView.svelte';
	import { downloadWav, playbackGain, playSamples, SAMPLE_RATE, type Playing } from '#lib/audio.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import {
		atSpeed,
		DEFAULT_LAB,
		heard,
		LAB_LEVEL,
		LAB_LIMITS,
		LAB_SHAPES,
		labSamples,
		noteName,
		toneSamples,
		ZOOMS,
		type LabSettings
	} from '#lib/sound-lab.ts';

	let { initial = DEFAULT_LAB }: { initial?: LabSettings } = $props();

	// svelte-ignore state_referenced_locally
	let settings = $state<LabSettings>({ ...initial });
	// How much of the tone the picture shows, in thousandths of a second
	let zoom = $state<number>(20);

	// What the ear gets, once the speed is counted
	const ear = $derived(heard(settings));
	// The picture: a short stretch of the tone as it sounds (so the speed squeezes the waves)
	const picture = $derived(toneSamples(settings, zoom / 1000, ear.frequency, false));
	const wavesShown = $derived(ear.frequency * (zoom / 1000));

	// ---- playing ----
	let playing = $state<Playing>();
	let playFailed = $state(false);

	function play(): void {
		playing?.stop();
		const started = playSamples(labSamples(settings), {
			gain: playbackGain(sound.settings.volume),
			rate: settings.speed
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
	onMount(() => () => playing?.stop());

	// The menu for everywhere that has no menu of its own: the browser's menu never shows in the tool
	function toolMenu(): MenuEntry[] {
		return [
			{
				label: playing ? 'Stop' : 'Play',
				icon: playing ? 'square' : 'play',
				action: () => (playing ? stop() : play())
			},
			{ label: 'Back to the starting tone', action: () => (settings = { ...DEFAULT_LAB }) }
		];
	}

	// Public, for the page around (the challenges)
	export function getSettings(): LabSettings {
		return { ...settings };
	}
	export function setSettings(next: LabSettings): void {
		Object.assign(settings, next);
	}

	const buttonClass =
		'inline-flex items-center gap-1.5 rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
	const quietButtonClass =
		'inline-flex items-center gap-1.5 rounded border border-muted-foreground/50 px-4 py-1.5 font-semibold hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50';
	const cardClass = 'space-y-2 rounded-xl border border-muted-foreground/30 p-4';
</script>

<div class="space-y-4" use:ownMenu={{ label: 'Sound lab menu', entries: toolMenu }}>
	<OwnMenu />
	<div class="flex flex-wrap items-center gap-2">
		<button type="button" class={buttonClass} onclick={play}>
			<SetIcon name="play" class="size-4" /> Play
		</button>
		<button type="button" class={quietButtonClass} disabled={!playing} onclick={stop}>
			<SetIcon name="square" class="size-4" /> Stop
		</button>
		<button
			type="button"
			class={quietButtonClass}
			onclick={() => downloadWav(atSpeed(labSamples(settings), settings.speed), 'my tone')}
		>
			<SetIcon name="download" class="size-4" /> Download .wav
		</button>
		<button
			type="button"
			class={quietButtonClass}
			onclick={() => Object.assign(settings, DEFAULT_LAB)}
		>
			<SetIcon name="rotate-ccw" class="size-4" /> Start again
		</button>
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

	<!-- On a wide screen the guide sits beside the picture, so the sliders stay in view -->
	<div class="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
		<!-- The wave -->
		<section aria-label="The wave" class="min-w-0 space-y-2">
			<WaveView
				samples={picture}
				scale={LAB_LEVEL}
				label="A {zoom} thousandths of a second stretch of the wave, with {wavesShown.toFixed(
					1
				)} waves in it."
				class="h-48"
				columns={3000}
			/>
			<div class="flex flex-wrap items-center gap-2 text-sm">
				<span class="font-semibold">Zoom: this picture shows</span>
				{#each ZOOMS as option (option)}
					<button
						type="button"
						aria-pressed={zoom === option}
						class="rounded border px-2 py-0.5 {zoom === option
							? 'border-primary bg-primary/10 font-semibold'
							: 'border-muted-foreground/50 hover:border-primary'}"
						onclick={() => (zoom = option)}
					>
						{option} ms
					</button>
				{/each}
				<span class="text-muted-foreground">(1000 ms is one second)</span>
			</div>
			<dl class="grid gap-2 sm:grid-cols-4" aria-live="polite">
				<div class="rounded border border-muted-foreground/30 p-2">
					<dt class="text-sm text-muted-foreground">Waves each second</dt>
					<dd class="text-lg font-bold tabular-nums">{Math.round(ear.frequency)}</dd>
					<dd class="text-xs text-muted-foreground">The pitch, as you hear it (after speed)</dd>
				</div>
				<div class="rounded border border-muted-foreground/30 p-2">
					<dt class="text-sm text-muted-foreground">Nearest note</dt>
					<dd class="text-lg font-bold">{noteName(ear.frequency)}</dd>
					<dd class="text-xs text-muted-foreground">The nearest note on a piano</dd>
				</div>
				<div class="rounded border border-muted-foreground/30 p-2">
					<dt class="text-sm text-muted-foreground">Waves in the picture</dt>
					<dd class="text-lg font-bold tabular-nums">{wavesShown.toFixed(1)}</dd>
					<dd class="text-xs text-muted-foreground">How many waves fit in the zoom</dd>
				</div>
				<div class="rounded border border-muted-foreground/30 p-2">
					<dt class="text-sm text-muted-foreground">Lasts</dt>
					<dd class="text-lg font-bold tabular-nums">{ear.seconds.toFixed(2)} s</dd>
					<dd class="text-xs text-muted-foreground">How long it plays (after speed)</dd>
				</div>
			</dl>
		</section>
		<aside class="h-fit rounded-xl bg-muted p-3 text-sm">
			<p class="font-semibold">How to read this</p>
			<ul class="mt-1 list-disc space-y-0.5 pl-5">
				<li>
					The picture is a short slice of the sound. <strong>Left to right is time.</strong> Up and down
					is how far the speaker is pushed.
				</li>
				<li>
					One bump up and one dip down is <strong>one wave</strong>. The number of waves in one
					second is the <strong>pitch</strong>.
				</li>
				<li>
					<strong>Zoom</strong> changes how much time the picture shows. It does not change the sound.
				</li>
				<li>
					The four boxes below the picture tell you the numbers. The sliders under them change the
					sound.
				</li>
			</ul>
		</aside>
	</div>

	<!-- The controls -->
	<div class="grid gap-4 lg:grid-cols-2">
		<section aria-labelledby="lab-pitch" class={cardClass}>
			<h2 id="lab-pitch" class="text-lg font-bold">Pitch</h2>
			<label for="lab-frequency" class="flex items-baseline justify-between font-semibold">
				<span>Waves each second</span>
				<output for="lab-frequency" class="text-sm tabular-nums">{settings.frequency} Hz</output>
			</label>
			<input
				id="lab-frequency"
				type="range"
				min={LAB_LIMITS.frequency.min}
				max={LAB_LIMITS.frequency.max}
				step="1"
				bind:value={settings.frequency}
				aria-describedby="lab-pitch-help"
				aria-valuetext="{settings.frequency} waves each second, {noteName(settings.frequency)}"
				class="w-full accent-primary"
			/>
			<p id="lab-pitch-help" class="text-sm text-muted-foreground">
				Pitch is how high or low a sound is. It is how many waves go past each second, measured in
				hertz (Hz). More waves each second make a higher sound. Try the picture at 20 ms: watch the
				waves squeeze together as the pitch goes up.
			</p>
		</section>

		<section aria-labelledby="lab-volume" class={cardClass}>
			<h2 id="lab-volume" class="text-lg font-bold">Volume</h2>
			<label for="lab-volume-slider" class="flex items-baseline justify-between font-semibold">
				<span>How tall the waves are</span>
				<output for="lab-volume-slider" class="text-sm tabular-nums">{settings.volume}%</output>
			</label>
			<input
				id="lab-volume-slider"
				type="range"
				min={LAB_LIMITS.volume.min}
				max={LAB_LIMITS.volume.max}
				step="1"
				bind:value={settings.volume}
				aria-describedby="lab-volume-help"
				class="w-full accent-primary"
			/>
			<p id="lab-volume-help" class="text-sm text-muted-foreground">
				Volume is how hard the speaker is pushed. Taller waves push harder, so the sound is louder.
				The pitch does not change, only the height. The picture always uses the same scale, so a
				quiet sound looks small.
			</p>
		</section>

		<section aria-labelledby="lab-speed" class={cardClass}>
			<h2 id="lab-speed" class="text-lg font-bold">Speed</h2>
			<label for="lab-speed-slider" class="flex items-baseline justify-between font-semibold">
				<span>How fast it is played</span>
				<output for="lab-speed-slider" class="text-sm tabular-nums">× {settings.speed}</output>
			</label>
			<input
				id="lab-speed-slider"
				type="range"
				min={LAB_LIMITS.speed.min}
				max={LAB_LIMITS.speed.max}
				step="0.05"
				bind:value={settings.speed}
				aria-describedby="lab-speed-help"
				class="w-full accent-primary"
			/>
			<p id="lab-speed-help" class="text-sm text-muted-foreground">
				Play a sound twice as fast and every wave goes past twice as quickly. So it is higher, and
				it lasts half as long, like a tape played too fast. Twice as fast is exactly one octave
				higher.
			</p>
		</section>

		<section aria-labelledby="lab-shape" class={cardClass}>
			<h2 id="lab-shape" class="text-lg font-bold">Wave shape</h2>
			<fieldset class="flex flex-wrap gap-2">
				<legend class="sr-only">The shape of the wave</legend>
				{#each LAB_SHAPES as shape (shape.id)}
					<label
						class="cursor-pointer rounded border px-3 py-1 has-focus-visible:outline-2 has-focus-visible:outline-primary {settings.shape ===
						shape.id
							? 'border-primary bg-primary/10 font-semibold'
							: 'border-muted-foreground/50 hover:border-primary'}"
					>
						<input
							type="radio"
							name="lab-shape"
							value={shape.id}
							bind:group={settings.shape}
							class="sr-only"
						/>
						{shape.label}
					</label>
				{/each}
			</fieldset>
			<p class="text-sm text-muted-foreground" aria-live="polite">
				{LAB_SHAPES.find((shape) => shape.id === settings.shape)?.help} The shape is the "colour" of a
				sound: a flute and a violin can play the same note, and the shape of their waves is what tells
				them apart.
			</p>
		</section>
	</div>

	<p class="text-sm text-muted-foreground">
		A computer stores a sound as a long list of numbers, {SAMPLE_RATE.toLocaleString('en-IE')} of them
		each second. Each number says how far the speaker is pushed out or pulled in at that moment. This
		picture is that list. Sounds can be louder than you expect, so start with your own volume low.
	</p>
</div>
