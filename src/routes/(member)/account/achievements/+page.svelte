<script lang="ts">
	// The achievements page: the achievements you have unlocked. More will go here, such as the ones
	// still to find.
	import { resolve } from '$app/paths';
	import AchievementList from '#lib/components/AchievementList.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Achievements | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl p-6">
	<h1 class="mb-2 text-3xl font-bold">Achievements</h1>
	<AchievementList unlocked={data.achievements} />
	<p class="mt-6 text-sm">
		<a href={resolve('/(member)/account/profile')} class="underline">Back to your profile</a>
	</p>
</div>
