<script lang="ts">
	// Choose who to give an award to. Members show by nickname and avatar only. The box filters the
	// list as you type.
	import { resolve } from '$app/paths';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();

	let search = $state('');
	let shown = $derived(
		data.members.filter((member) =>
			member.nickname.toLowerCase().includes(search.trim().toLowerCase())
		)
	);
</script>

<svelte:head>
	<title>Give an award | CarrickDojo Club</title>
</svelte:head>

<Page>
	<h1 class="mb-4 text-3xl font-bold">Give an award</h1>

	<label for="search" class="mb-1 block font-semibold">Who is it for?</label>
	<input
		id="search"
		type="search"
		bind:value={search}
		placeholder="Type a nickname"
		class="mb-4 w-full rounded border border-muted-foreground/50 bg-background px-3 py-2"
	/>

	{#if data.members.length === 0}
		<p>No members yet. A member shows up here after opening their own profile page once.</p>
	{:else if shown.length === 0}
		<p>Nobody has that nickname.</p>
	{:else}
		<ul class="grid gap-2 sm:grid-cols-2">
			{#each shown as member (member.id)}
				<li>
					<a
						href={resolve('/(member)/mentor/award/[member]', { member: member.id })}
						class="flex items-center gap-3 rounded border border-muted-foreground/30 p-3 hover:border-primary"
					>
						<Avatar avatar={member.avatar} class="size-12" />
						<span class="font-semibold">{member.nickname}</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</Page>
