<script lang="ts">
	// A public page with the sound lab: a plain tone to see and change. Nothing is saved. The
	// challenges for the lab are on the Sound challenges page. See src/lib/components/SoundLab.svelte.
	import { resolve } from '$app/paths';
	import Page from '#lib/components/Page.svelte';
	import SoundLab from '#lib/components/SoundLab.svelte';
</script>

<svelte:head>
	<title>Sound lab | CarrickDojo Club</title>
	<meta
		name="description"
		content="See what a sound looks like. Change the pitch, volume, speed and shape of a wave and watch the picture change."
	/>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">🌊 Sound lab</h1>
	<p class="mb-4">
		A sound is a wave. Here you can <strong>see</strong> it and <strong>change</strong> it. Move a
		slider and watch the picture, then press <strong>Play</strong> to hear what you made. Nothing
		you do here is saved or sent anywhere. Want a goal? Try the
		<a href={resolve('/(public)/sound-challenges')} class="underline">sound challenges</a>.
	</p>

	<SoundLab />
</Page>
