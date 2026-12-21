<script lang="ts">
	// A holding page until registration opens. When it does, this page becomes the real thing.
	import { resolve } from '$app/paths';
	import roundel from '#lib/assets/coderdojo-roundel.svg';
</script>

<svelte:head>
	<title>Register | CarrickDojo Club</title>
	<meta name="description" content="Registration for CarrickDojo opens soon." />
</svelte:head>

<div class="grid flex-1 place-items-center p-6 text-center">
	<div class="max-w-md space-y-5">
		<img src={roundel} alt="" width="96" height="96" class="mx-auto" />
		<h1 class="font-heading text-3xl font-bold">Register</h1>
		<p class="text-lg">Registration for the new year opens soon.</p>
		<p class="text-muted-foreground">
			Check back here, or watch the news on the front page. We will post it as soon as it opens.
		</p>
		<a
			href={resolve('/(public)')}
			class="inline-block font-semibold text-primary underline underline-offset-4"
		>
			Back to the front page
		</a>
	</div>
</div>
