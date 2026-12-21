<script lang="ts">
	// Every achievement, shown faded, for people who are not members: what ninjas can earn. It reads
	// src/content/achievements.json and nothing else, so it has no server code and costs nothing.
	import { resolve } from '$app/paths';
	import AchievementList from '#lib/components/AchievementList.svelte';
	import Page from '#lib/components/Page.svelte';
</script>

<svelte:head>
	<title>Achievements | CarrickDojo Club</title>
	<meta
		name="description"
		content="The achievements ninjas can earn at CarrickDojo, from common to legendary."
	/>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">🏅 Achievements</h1>
	<p class="mb-4">
		Ninjas earn these for coding, making things, helping others and more. Members collect them on
		their profile.
	</p>
	<AchievementList unlocked={[]} visitor />
	<p class="mt-6">
		<a href={resolve('/(public)/register')} class="underline">See what to expect when you join</a>
	</p>
</Page>
