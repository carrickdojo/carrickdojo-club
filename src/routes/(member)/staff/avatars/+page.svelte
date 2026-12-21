<script lang="ts">
	// All saved avatars, for Champions and Safeguarding Officers. Only nicknames are shown.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { avatarFile } from '#lib/avatars.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>All avatars · CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-6">
	<header>
		<h1 class="text-3xl font-bold">All avatars</h1>
		<p class="text-muted-foreground">
			Every saved pixel art avatar, for the Champion and Safeguarding Officer. Only nicknames are
			shown. Delete any that should not be here: the member goes back to their classic avatar.
		</p>
	</header>

	{#if form?.message}
		<p role="status" class="rounded border border-muted-foreground/40 p-3">{form.message}</p>
	{/if}

	{#if data.avatars.length === 0}
		<p>No avatars have been saved yet.</p>
	{:else}
		<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
			{#each data.avatars as avatar (avatar.id)}
				<li class="space-y-2 rounded border border-muted-foreground/40 p-2">
					<img
						src={resolve('/(member)/avatars/[file]', { file: avatarFile(avatar.id) })}
						alt="Avatar called {avatar.title}"
						class="aspect-square w-full bg-muted-foreground/10 object-contain [image-rendering:pixelated]"
					/>
					<p class="truncate font-semibold">{avatar.title}</p>
					<p class="truncate text-sm text-muted-foreground">
						{avatar.nickname} · {avatar.size} × {avatar.size}{avatar.frames > 1
							? ` · ${avatar.frames} frames`
							: ''}
					</p>
					{#if avatar.inUse}<p class="text-sm font-semibold text-primary">In use</p>{/if}
					<form
						method="post"
						action="?/remove"
						use:enhance={({ cancel }) => {
							if (!confirm(`Delete "${avatar.title}" by ${avatar.nickname}?`)) cancel();
						}}
					>
						<input type="hidden" name="id" value={avatar.id} />
						<button
							class="w-full rounded border border-muted-foreground/50 px-2 py-1 font-semibold hover:border-primary"
						>
							Delete
						</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</Page>
