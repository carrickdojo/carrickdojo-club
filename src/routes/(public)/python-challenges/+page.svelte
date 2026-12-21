<script lang="ts">
	// A public page with the Python tool and the Python challenges. Anyone can try the challenges;
	// a signed-in member's ticks are saved and earn badges. See src/lib/components/PythonChallenges.svelte.
	import Page from '#lib/components/Page.svelte';
	import PythonChallenges from '#lib/components/PythonChallenges.svelte';
</script>

<svelte:head>
	<title>Python challenges | CarrickDojo Club</title>
	<meta
		name="description"
		content="Learn Python by writing small programs. Each challenge checks your program and ticks off when it works."
	/>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">🐍 Python challenges</h1>
	<p class="mb-4">
		Write a small Python program for each challenge, then press <strong>Check my program</strong>.
		It runs in your browser, and <strong>nothing you write can change your computer</strong>. Use
		<strong>Run</strong> to try your program as often as you like.
	</p>

	<PythonChallenges />
</Page>
