<script lang="ts">
	// "Comfort": the motion and sound settings on the account page, with a live demo and a short
	// "why this matters" for each, because being able to control movement and sound is part of
	// accessibility and we want ninjas to learn why. Nothing is kept until a Save button is pressed.
	// The forms post to the account page's own `motion` and `sound` actions.
	import { enhance } from '$app/forms';
	import MotionDemo from '#lib/components/MotionDemo.svelte';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import {
		DEFAULT_MOTION,
		MOTION_ASPECTS,
		MOTION_CHOICES,
		motionAllowed,
		type Motion,
		type MotionAspect,
		type MotionChoice
	} from '#lib/motion.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { COLOURS } from '#lib/nav.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import {
		DEFAULT_SOUND,
		SOUND_ASPECTS,
		type SoundChoice,
		type SoundSettings
	} from '#lib/sound.ts';

	let {
		motionSettings,
		soundSettings,
		motionSaved = false,
		soundSaved = false
	}: {
		motionSettings: Motion;
		soundSettings: SoundSettings;
		motionSaved?: boolean;
		soundSaved?: boolean;
	} = $props();

	// What has been changed and not saved yet. Until something changes it is the saved settings.
	let editedMotion = $state<Motion>();
	let editedSound = $state<SoundSettings>();
	const m = $derived(editedMotion ?? motionSettings);
	const s = $derived(editedSound ?? soundSettings);

	// Finds out whether the browser itself asks for less motion
	$effect(() => motion.init());

	const pill = (colour: 'make' | 'sessions') =>
		`cursor-pointer rounded-full border-2 border-muted-foreground/40 bg-background px-4 py-1.5 text-sm font-semibold transition-transform hover:scale-105 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100 ${COLOURS[colour].pill}`;
	const buttonFor = (colour: 'make' | 'sessions') =>
		`rounded-full px-5 py-2 font-semibold transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100 ${COLOURS[colour].dot}`;
	const quietButton =
		'rounded-full border-2 border-muted-foreground/50 px-4 py-1.5 text-sm font-semibold hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
	const savedClass =
		'inline-flex items-center gap-1.5 rounded-full bg-cat-make px-3 py-1 text-sm font-semibold text-black';

	const SOUND_CHOICES: { id: SoundChoice; label: string }[] = [
		{ id: 'on', label: 'On' },
		{ id: 'off', label: 'Off' }
	];

	const setMotion = (id: MotionAspect, choice: MotionChoice) =>
		(editedMotion = { ...m, [id]: choice });
	const setSound = (id: (typeof SOUND_ASPECTS)[number]['id'], choice: SoundChoice) =>
		(editedSound = { ...s, [id]: choice });

	// Ready-made mixes. They only fill in the choices: you still press Save.
	const PRESETS = [
		{
			id: 'calm',
			label: 'Calm',
			blurb: 'Nothing moves and nothing makes a sound.',
			motion: Object.fromEntries(MOTION_ASPECTS.map((a) => [a.id, 'never'])) as Motion,
			sound: {
				...DEFAULT_SOUND,
				volume: 40,
				...Object.fromEntries(SOUND_ASPECTS.map((a) => [a.id, 'off']))
			} as SoundSettings
		},
		{
			id: 'balanced',
			label: 'Balanced',
			blurb: 'Movement follows your browser. Sounds are on.',
			motion: { ...DEFAULT_MOTION },
			sound: { ...DEFAULT_SOUND }
		},
		{
			id: 'full',
			label: 'Full on',
			blurb: 'Everything moves and everything makes a sound.',
			motion: Object.fromEntries(MOTION_ASPECTS.map((a) => [a.id, 'always'])) as Motion,
			sound: {
				...DEFAULT_SOUND,
				volume: 80,
				...Object.fromEntries(SOUND_ASPECTS.map((a) => [a.id, 'on']))
			} as SoundSettings
		}
	];
	function applyPreset(preset: (typeof PRESETS)[number]) {
		editedMotion = { ...preset.motion };
		editedSound = { ...preset.sound };
	}

	// The volume slider's own value, so the number beside it moves as you drag
	const volume = $derived(s.volume);
	const changed = $derived(
		JSON.stringify(m) !== JSON.stringify(motionSettings) ||
			JSON.stringify(s) !== JSON.stringify(soundSettings)
	);
</script>

<div class="space-y-8">
	<details class="rounded-xl border-2 border-muted-foreground/30 bg-background p-4">
		<summary
			class="flex cursor-pointer items-center gap-2 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
		>
			<SetIcon name="lightbulb" class="size-5 text-cat-learn-text" />
			Why can you choose this?
		</summary>
		<div class="mt-3 space-y-2">
			<p>
				People are different. Some people love movement and sound on a screen. For others it makes
				words hard to read, makes it hard to focus, or makes them feel dizzy or ill. A good website
				lets each person decide, and does not make them ask.
			</p>
			<p>
				Your computer or phone has a "reduce motion" setting for this. The site listens to it, and
				here you can also choose for each part on its own. Giving people control is part of
				<strong>accessibility</strong>: making things that everyone can use. The web accessibility
				rules (WCAG) say people must be able to stop moving things, and that flashing must be
				avoided, because it can cause seizures.
			</p>
			<p>When you build your own pages, remember this: let people turn movement and sound off.</p>
			<p class="text-sm text-muted-foreground" role="status">
				Your browser's own reduce-motion setting is
				<strong>{motion.reduced ? 'on (it asks for less movement)' : 'off'}</strong>.
			</p>
		</div>
	</details>

	<section aria-labelledby="presets-heading" class="space-y-2">
		<h3 id="presets-heading" class="text-lg font-bold">Start from a mix</h3>
		<p class="text-sm text-muted-foreground">
			A quick way to set everything. It only fills in the choices below: nothing is kept until you
			press a Save button.
		</p>
		<div class="flex flex-wrap gap-3">
			{#each PRESETS as preset (preset.id)}
				<button type="button" class={quietButton} onclick={() => applyPreset(preset)}>
					<span class="block">{preset.label}</span>
					<span class="block text-xs font-normal text-muted-foreground">{preset.blurb}</span>
				</button>
			{/each}
		</div>
		{#if changed}
			<p role="status" class="text-sm font-semibold">
				You have changes that are not saved yet. Press Save under Movement and under Sound.
			</p>
		{/if}
	</section>

	<section aria-labelledby="movement-heading">
		<h3 id="movement-heading" class="mb-1 flex items-center gap-2 text-lg font-bold">
			<SetIcon name="zap" class="size-5 text-cat-make-text" /> Movement
		</h3>
		<p class="mb-4 text-sm text-muted-foreground">
			For each part of the site, choose whether it moves. "Follow my browser" uses your browser's
			own reduce-motion setting.
		</p>
		<form
			method="POST"
			action="?/motion"
			class="space-y-4"
			use:enhance={() =>
				async ({ result, update }) => {
					await update({ reset: false });
					if (result.type === 'success' && result.data?.motion) {
						motion.set(result.data.motion);
						editedMotion = undefined;
						sound.play('menus', 'pop-small', 0.6);
					}
				}}
		>
			<ul class="grid gap-4 xl:grid-cols-2">
				{#each MOTION_ASPECTS as aspect (aspect.id)}
					<li class="space-y-3 rounded-xl border-2 border-muted-foreground/30 bg-background p-4">
						<fieldset class="space-y-1">
							<legend class="font-bold">{aspect.label}</legend>
							<p class="text-sm text-muted-foreground">{aspect.help}</p>
							<div class="flex flex-wrap gap-2 pt-1">
								{#each MOTION_CHOICES as option (option.id)}
									<label class={pill('make')}>
										<input
											type="radio"
											class="sr-only"
											name={aspect.id}
											value={option.id}
											checked={m[aspect.id] === option.id}
											onchange={() => setMotion(aspect.id, option.id)}
										/>
										{option.label}
									</label>
								{/each}
							</div>
						</fieldset>
						<MotionDemo kind={aspect.id} moves={motionAllowed(m[aspect.id], motion.reduced)} />
						<p class="text-sm">
							<strong>Why it matters:</strong>
							{aspect.why}
						</p>
					</li>
				{/each}
			</ul>
			<div class="flex flex-wrap items-center gap-3">
				<button class={buttonFor('make')}>Save movement settings</button>
				{#if motionSaved && !changed}
					<p role="status" class={savedClass}><SetIcon name="check" class="size-4" /> Saved</p>
				{/if}
			</div>
		</form>
	</section>

	<section aria-labelledby="sound-heading">
		<h3 id="sound-heading" class="mb-1 flex items-center gap-2 text-lg font-bold">
			<SetIcon name="volume-2" class="size-5 text-cat-sessions-text" /> Sound
		</h3>
		<p class="mb-4 text-sm text-muted-foreground">
			Choose how loud the site is, and which parts make sound. Your browser only plays sound after
			you have clicked or tapped the page. Sound has its own settings: you can want less movement
			and still hear a fanfare, or the other way round.
		</p>
		<form
			method="POST"
			action="?/sound"
			class="space-y-4"
			use:enhance={() =>
				async ({ result, update }) => {
					await update({ reset: false });
					if (result.type === 'success' && result.data?.sound) {
						sound.set(result.data.sound);
						editedSound = undefined;
						sound.play('menus', 'pop-small', 0.6);
					}
				}}
		>
			<div class="space-y-1 rounded-xl border-2 border-muted-foreground/30 bg-background p-4">
				<label for="sound-volume" class="font-bold">Volume</label>
				<div class="flex items-center gap-3">
					<SetIcon
						name={volume === 0 ? 'volume-x' : 'volume-2'}
						class="size-6 shrink-0 text-cat-sessions-text"
					/>
					<input
						id="sound-volume"
						type="range"
						name="volume"
						min="0"
						max="100"
						step="5"
						value={volume}
						oninput={(event) => (editedSound = { ...s, volume: Number(event.currentTarget.value) })}
						onchange={() => sound.preview('pop-small', volume)}
						class="h-3 w-full max-w-sm accent-cat-sessions"
					/>
					<output for="sound-volume" class="w-12 font-bold tabular-nums">{volume}%</output>
				</div>
			</div>
			<ul class="grid gap-4 xl:grid-cols-2">
				{#each SOUND_ASPECTS as aspect (aspect.id)}
					<li class="space-y-3 rounded-xl border-2 border-muted-foreground/30 bg-background p-4">
						<fieldset class="space-y-1">
							<legend class="font-bold">{aspect.label}</legend>
							<p class="text-sm text-muted-foreground">{aspect.help}</p>
							<div class="flex flex-wrap items-center gap-2 pt-1">
								{#each SOUND_CHOICES as option (option.id)}
									<label class={pill('sessions')}>
										<input
											type="radio"
											class="sr-only"
											name={aspect.id}
											value={option.id}
											checked={s[aspect.id] === option.id}
											onchange={() => setSound(aspect.id, option.id)}
										/>
										{option.label}
									</label>
								{/each}
								<button
									type="button"
									class={quietButton}
									onclick={() => sound.preview(aspect.demo, volume)}
								>
									<SetIcon name="play" class="mr-1 inline size-4" />Hear it
								</button>
							</div>
						</fieldset>
						<p class="text-sm">
							<strong>Why it matters:</strong>
							{aspect.why}
						</p>
					</li>
				{/each}
			</ul>
			<div class="flex flex-wrap items-center gap-3">
				<button class={buttonFor('sessions')}>Save sound settings</button>
				{#if soundSaved && !changed}
					<p role="status" class={savedClass}><SetIcon name="check" class="size-4" /> Saved</p>
				{/if}
			</div>
		</form>
	</section>
</div>
