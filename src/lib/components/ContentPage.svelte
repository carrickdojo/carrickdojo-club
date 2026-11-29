<script lang="ts">
	import ContentBadges from '#lib/components/ContentBadges.svelte';
	import type { Page } from '#lib/content.ts';
	import type { Snippet } from 'svelte';

	let { page, sectionTitle, children }: { page: Page; sectionTitle: string; children: Snippet } =
		$props();

	// The club site's public repository, for the history and edit links
	const REPO = 'https://github.com/carrickdojo/carrickdojo-club';

	// An unpublished page is only shown in `npm run dev`. On the live site, readers see a notice
	// and the page's text is never sent (see the unpublished-pages plugin in vite.config.ts).
	const hidden = $derived(!page.published && !import.meta.env.DEV);

	const day = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		});
</script>

<svelte:head>
	{#if hidden}
		<title>Not published | CarrickDojo Club</title>
		<meta name="robots" content="noindex" />
	{:else}
		<title>{page.title} | {sectionTitle} | CarrickDojo Club</title>
		{#if page.description}
			<meta name="description" content={page.description} />
		{/if}
		{#if !page.published}
			<meta name="robots" content="noindex" />
		{/if}
	{/if}
</svelte:head>

{#if hidden}
	<article class="mx-auto prose w-full p-6">
		<h1 class="mb-4 text-3xl font-bold">This page is not published yet</h1>
		<p>We are still working on it. Please check back soon.</p>
	</article>
{:else}
	<article class="mx-auto prose w-full p-6">
		<h1 class="mb-4 text-3xl font-bold">{page.title}</h1>
		<ContentBadges doc={page} />
		{@render children()}
	</article>

	<footer class="mx-auto w-full max-w-prose border-t border-muted/30 p-6 text-sm text-muted">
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
			<a href="{REPO}/commits/main/{page.file}" class="hover:text-accent">View history</a>
			<a href="{REPO}/edit/main/{page.file}" class="hover:text-accent">Suggest a change</a>
		</p>
	</footer>
{/if}
