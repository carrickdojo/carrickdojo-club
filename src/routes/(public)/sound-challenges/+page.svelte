<script lang="ts">
	// A public page with the sound tools and the sound challenges. Anyone can try the challenges; a
	// signed-in member's ticks are saved and earn badges. See src/lib/components/SoundChallenges.svelte.
	import Page from '#lib/components/Page.svelte';
	import SoundChallenges from '#lib/components/SoundChallenges.svelte';
</script>

<svelte:head>
	<title>Sound challenges | CarrickDojo Club</title>
	<meta
		name="description"
		content="Make sound effects, explore waves and build beats. Each challenge checks your sound and ticks off when it works."
	/>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">🔊 Sound challenges</h1>
	<p class="mb-4">
		Make a sound for each challenge, then press <strong>Check my sound</strong>. There are four
		sets: the first uses the <strong>effect maker</strong>, the second uses the
		<strong>sound lab</strong>, the third uses the <strong>beat maker</strong> and the fourth uses
		<strong>Song Maker</strong>. Press
		<strong>Play</strong> to hear your sound as often as you like. Nothing here can change your computer,
		and nothing you make is recorded.
	</p>

	<SoundChallenges />
</Page>
