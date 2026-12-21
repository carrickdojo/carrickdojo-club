<script lang="ts">
	// Projects waiting for a mentor's decision (achievements and belts)
	import { resolve } from '$app/paths';
	import Avatar from '#lib/components/Avatar.svelte';
	import ProjectThumb from '#lib/components/ProjectThumb.svelte';
	import { ACHIEVEMENTS } from '#lib/achievements.ts';
	import { BELTS } from '#lib/belts.ts';
	import { kindLabel } from '#lib/projects.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Handed in | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-6">
	<h1 class="text-3xl font-bold">Handed in</h1>
	<p>
		Projects members handed in for an achievement or a belt. Presentations are on the
		<a href={resolve('/(member)/mentor/present')} class="font-semibold text-primary underline">
			Present
		</a>
		page.
	</p>
	{#if data.waiting.length === 0}
		<p>Nothing is waiting.</p>
	{:else}
		<ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.waiting as entry (entry.id)}
				<li class="overflow-hidden rounded border border-muted-foreground/30 hover:border-primary">
					<a href={resolve('/(member)/mentor/submissions/[id]', { id: entry.id })} class="block">
						<ProjectThumb thumbnail={entry.thumbnail} kind={entry.kind} />
						<span class="block space-y-1 p-3">
							<span class="flex items-center gap-2">
								{#if entry.owner}
									<Avatar avatar={entry.owner.avatar} class="size-8" />
								{/if}
								<span class="truncate font-bold">{entry.title}</span>
							</span>
							<span class="block text-sm text-muted-foreground">
								{kindLabel(entry.kind)} by {entry.owner?.nickname}
							</span>
							<span class="block text-sm font-semibold">
								For {entry.target === 'belt'
									? `the ${BELTS.find((belt) => belt.id === entry.targetId)?.label} belt`
									: (ACHIEVEMENTS.find((a) => a.id === entry.targetId)?.title ?? 'an achievement')}
							</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</Page>
