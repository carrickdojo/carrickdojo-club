<script lang="ts">
	// The sound library gallery. Search, groups and tags are plain links and a plain form, so it works
	// without scripts too. To use a sound in a web page, open a web page project and press Insert, then
	// Sounds.
	import { resolve } from '$app/paths';
	import Page from '#lib/components/Page.svelte';
	import SoundCard from '#lib/components/SoundCard.svelte';
	import { LIBRARY_MAX_SECONDS } from '#lib/sound-library.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// The settings part of an address ("?category=game&page=2") with some settings changed. The page
	// number goes back to 1 unless it is given.
	function query(change: Partial<Record<'q' | 'category' | 'tag' | 'page', string>>): string {
		const next: Record<string, string> = { ...data.search, page: '', ...change };
		const parts = Object.entries(next)
			.filter(([, value]) => value)
			.map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
		return parts.length > 0 ? `?${parts.join('&')}` : '';
	}

	const chip = (active: boolean): string =>
		`rounded border px-3 py-1 text-sm font-semibold ${
			active ? 'border-primary bg-primary/20' : 'border-muted-foreground/40 hover:border-primary'
		}`;
	const filtering = $derived(Boolean(data.search.q || data.search.category || data.search.tag));
</script>

<svelte:head>
	<title>Sound library | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-5">
	<div>
		<h1 class="text-3xl font-bold">🔊 Sound library</h1>
		<p class="max-w-prose">
			Sounds you can use in your projects. To use one in a web page, open a web page project, press
			<strong>Insert</strong>, then <strong>Sounds</strong>. To share your own, open a sound effect
			project and press <strong>Submit to the library</strong> (sounds of {LIBRARY_MAX_SECONDS} seconds
			or less). A reviewer checks every sound first.
		</p>
	</div>

	{#if form?.reported}
		<p role="status" class="rounded border-2 border-green-600 p-2 font-semibold">
			Thank you. A curator will look at that sound.
		</p>
	{:else if form?.message}
		<p role="alert" class="rounded border-2 border-destructive p-2">{form.message}</p>
	{/if}

	<form
		method="GET"
		action={resolve('/(member)/sound-library')}
		role="search"
		class="flex flex-wrap gap-2"
	>
		<label for="q" class="sr-only">Search sounds</label>
		<input
			id="q"
			name="q"
			type="search"
			value={data.search.q}
			maxlength="60"
			placeholder="Search for a laser, a coin, a boom…"
			class="min-w-60 flex-1 rounded border border-muted-foreground/50 bg-background px-3 py-2"
		/>
		{#if data.search.category}
			<input type="hidden" name="category" value={data.search.category} />
		{/if}
		<button
			type="submit"
			class="rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90"
		>
			Search
		</button>
		{#if filtering}
			<a
				href={resolve('/(member)/sound-library')}
				class="px-3 py-2 font-semibold text-primary underline"
			>
				Clear
			</a>
		{/if}
	</form>

	<nav aria-label="Groups" class="flex flex-wrap gap-1">
		<a
			href="{resolve('/(member)/sound-library')}{query({ category: '' })}"
			class={chip(!data.search.category)}
		>
			All
		</a>
		{#each data.groups as item (item.id)}
			{#if item.count > 0 || item.id === data.search.category}
				<a
					href="{resolve('/(member)/sound-library')}{query({ category: item.id })}"
					class={chip(data.search.category === item.id)}
					aria-current={data.search.category === item.id ? 'true' : undefined}
				>
					{item.label} <span class="text-muted-foreground">{item.count}</span>
				</a>
			{/if}
		{/each}
	</nav>

	{#if data.tags.length > 0}
		<nav aria-label="Tags" class="flex flex-wrap gap-1 text-sm">
			{#each data.tags as item (item.tag)}
				<a
					href="{resolve('/(member)/sound-library')}{query({
						tag: data.search.tag === item.tag ? '' : item.tag
					})}"
					class={chip(data.search.tag === item.tag)}
					aria-current={data.search.tag === item.tag ? 'true' : undefined}
				>
					#{item.tag}
				</a>
			{/each}
		</nav>
	{/if}

	<p role="status" class="text-sm text-muted-foreground">
		{data.total}
		{data.total === 1 ? 'sound' : 'sounds'}{filtering ? ' found' : ''}
	</p>

	{#if data.items.length === 0}
		<p class="rounded border border-muted-foreground/30 p-4">
			{filtering
				? 'No sounds found. Try other words.'
				: 'There are no sounds here yet. Make one with the sound effect maker, then submit it. A reviewer will look at it.'}
		</p>
	{:else}
		<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
			{#each data.items as item (item.id)}
				<li>
					<SoundCard {item}>
						{#snippet actions()}
							<form method="post" action="?/report">
								<input type="hidden" name="id" value={item.id} />
								<button
									type="submit"
									class="rounded border border-muted-foreground/50 px-3 py-1 text-sm hover:border-destructive"
								>
									Report this sound
								</button>
							</form>
						{/snippet}
					</SoundCard>
				</li>
			{/each}
		</ul>
		<p class="text-sm text-muted-foreground">
			Press <strong>Report this sound</strong> if a sound is rude, scary or not right for a club for young
			people. A curator will look at it again.
		</p>
	{/if}

	{#if data.pages > 1}
		<nav aria-label="Pages" class="flex items-center justify-center gap-3">
			{#if data.page > 1}
				<a
					href="{resolve('/(member)/sound-library')}{query({ page: String(data.page - 1) })}"
					class={chip(false)}
					rel="prev"
				>
					Previous
				</a>
			{/if}
			<span>Page {data.page} of {data.pages}</span>
			{#if data.page < data.pages}
				<a
					href="{resolve('/(member)/sound-library')}{query({ page: String(data.page + 1) })}"
					class={chip(false)}
					rel="next"
				>
					Next
				</a>
			{/if}
		</nav>
	{/if}
</Page>
