<script lang="ts">
	// The achievements page: the ones you have unlocked, then the ones still to earn (faded).
	import { resolve } from '$app/paths';
	import AchievementList from '#lib/components/AchievementList.svelte';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Achievements | CarrickDojo Club</title>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">Achievements</h1>
	<AchievementList unlocked={data.achievements} showLocked />
	<p class="mt-6 text-sm">
		<a href={resolve('/(member)/mise')} class="underline">Back to your profile</a>
	</p>
</Page>
