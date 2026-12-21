<script lang="ts">
	// The queue for the end of the session. A mentor account connected to the projector opens each
	// project from here. (A screen role for the projector itself will come later.)
	import { resolve } from '$app/paths';
	import Avatar from '#lib/components/Avatar.svelte';
	import ProjectThumb from '#lib/components/ProjectThumb.svelte';
	import { kindLabel } from '#lib/projects.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Present | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-6">
	<h1 class="text-3xl font-bold">Present</h1>
	<p>
		Projects waiting to be shown on the big screen, oldest first. Test each one before the room sees
		it.
	</p>
	{#if data.queue.length === 0}
		<p>Nobody is waiting to present.</p>
	{:else}
		<ol class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.queue as entry, index (entry.id)}
				<li class="overflow-hidden rounded border border-muted-foreground/30 hover:border-primary">
					<a href={resolve('/(member)/mentor/present/[id]', { id: entry.id })} class="block">
						<ProjectThumb thumbnail={entry.thumbnail} kind={entry.kind} />
						<span class="flex items-center gap-3 p-3">
							{#if entry.owner}
								<Avatar avatar={entry.owner.avatar} class="size-10" />
							{/if}
							<span class="min-w-0">
								<span class="block truncate font-bold">{index + 1}. {entry.title}</span>
								<span class="block text-sm text-muted-foreground">
									{kindLabel(entry.kind)} by {entry.owner?.nickname}
								</span>
							</span>
						</span>
					</a>
				</li>
			{/each}
		</ol>
	{/if}
</Page>
