<script module lang="ts">
	// Only one library sound plays at a time: starting one stops the one before it
	let stopCurrent: (() => void) | undefined;
</script>

<script lang="ts">
	// One sound: its name, who made it (a nickname or "a ninja"), its licence, a small picture of how
	// loud it gets, what it sounds like in words, and a Play button. Pages put their own buttons in
	// `actions` (Report, Insert, the reviewer's form). A sound in the library is a file that is played
	// from the sounds address. A sound waiting for review has no file yet: it is made again in the
	// browser from its recipe.
	import type { Snippet } from 'svelte';
	import { buildSamples, playbackGain, playSamples } from '#lib/audio.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { isLicense, licenseInfo } from '#lib/projects.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { librarySoundUrl, type CardSound } from '#lib/sound-library.ts';
	import { samplePeaks } from '#lib/sound-wav.ts';

	let {
		item,
		actions
	}: {
		item: CardSound;
		actions?: Snippet;
	} = $props();

	const samples = $derived(item.effect ? buildSamples(item.effect) : undefined);
	const bars = $derived(item.peaks ?? (samples ? samplePeaks(samples) : []));
	// A licence the club knows has a name and a link. One a curator typed is shown as it was typed.
	const licence = $derived(
		isLicense(item.licence) ? licenseInfo(item.licence) : { label: item.licence, url: '' }
	);
	let failed = $state(false);

	function play(): void {
		stopCurrent?.();
		stopCurrent = undefined;
		failed = false;
		if (samples) {
			const started = playSamples(samples, { gain: playbackGain(sound.settings.volume) });
			failed = started === undefined;
			if (started) stopCurrent = started.stop;
			return;
		}
		if (!item.file) return;
		const audio = new Audio(librarySoundUrl(item.file));
		audio.volume = Math.min(1, playbackGain(sound.settings.volume));
		audio.onerror = () => (failed = true);
		stopCurrent = () => audio.pause();
		audio.play().catch(() => (failed = true));
	}
</script>

<article class="space-y-2 rounded-xl border border-muted-foreground/30 p-3">
	<div class="flex items-start justify-between gap-2">
		<div class="min-w-0">
			<h3 class="truncate font-bold">{item.title}</h3>
			<p class="text-sm text-muted-foreground">
				{#if item.credit}by {item.credit}{:else}No credit{/if}
				· {item.seconds.toFixed(2)} s ·
				{#if licence.url}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={licence.url} class="underline" target="_blank" rel="noreferrer">
						{licence.label}
					</a>
				{:else}
					{licence.label}
				{/if}
			</p>
		</div>
		<button
			type="button"
			onclick={play}
			aria-label="Play {item.title}"
			class="inline-flex shrink-0 items-center gap-1.5 rounded bg-primary px-3 py-1.5 font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
		>
			<SetIcon name="play" class="size-4" /> Play
		</button>
	</div>
	{#if bars.length > 0}
		<!-- A small picture of how loud the sound gets, from start to end. The words say the rest. -->
		<svg
			viewBox="0 0 96 32"
			preserveAspectRatio="none"
			class="h-12 w-full text-primary"
			aria-hidden="true"
		>
			{#each bars as bar, index (index)}
				{@const height = Math.max(1, (bar / 100) * 28)}
				<rect x={index * 2 + 0.3} y={16 - height / 2} width="1.4" {height} fill="currentColor" />
			{/each}
		</svg>
	{/if}
	{#if item.description}
		<p class="text-sm">{item.description}</p>
	{/if}
	{#if failed}
		<p role="alert" class="text-sm font-semibold text-destructive">
			This browser could not play the sound. Try again.
		</p>
	{/if}
	{#if actions}
		<div class="flex flex-wrap items-center gap-2">{@render actions()}</div>
	{/if}
</article>
