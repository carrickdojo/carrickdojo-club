<script lang="ts">
	// The frame around any content page: title, badges, picture, the page's text (the `children`)
	// and a footer with its dates and links to its history on GitHub. Docs, safeguarding, the
	// welcome message and the charter all use it so they look and behave the same.
	import ContentBadges from '#lib/components/ContentBadges.svelte';
	import type { Page } from '#lib/content.ts';
	import type { Snippet } from 'svelte';

	let {
		page,
		sectionTitle,
		image,
		children
	}: { page: Page; sectionTitle: string; image?: string; children: Snippet } = $props();

	// The club site's public repository, for the history and edit links
	const REPO = 'https://github.com/carrickdojo/carrickdojo-club';

	// A date such as '2026-11-29' written as '29 November 2026', in Irish style
	const day = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		});
</script>

<svelte:head>
	<title>{page.title} | {sectionTitle} | CarrickDojo Club</title>
	{#if page.description}
		<meta name="description" content={page.description} />
	{/if}
	{#if !page.published}
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

<article class="prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">{page.title}</h1>
	<ContentBadges doc={page} />
	{#if image}
		<img src={image} alt={page.imageAlt ?? ''} class="my-6 w-full max-w-md rounded-lg" />
	{/if}
	{@render children()}
</article>

<footer
	class="w-full max-w-prose border-t border-muted-foreground/30 p-6 text-sm text-muted-foreground"
>
	<p class="flex flex-wrap gap-x-4 gap-y-1">
		{#if page.created}
			<span>Written <time datetime={page.created}>{day(page.created)}</time></span>
		{/if}
		{#if page.updated && page.updated !== page.created}
			<span>Updated <time datetime={page.updated}>{day(page.updated)}</time></span>
		{/if}
		{#if page.revisions}
			<span>Revisions {page.revisions}</span>
		{/if}
	</p>
	<p class="mt-2 flex flex-wrap gap-x-4 gap-y-1">
		<a href="{REPO}/commits/main/{page.file}" class="hover:text-primary">View history</a>
		<a href="{REPO}/edit/main/{page.file}" class="hover:text-primary">Suggest a change</a>
	</p>
</footer>
