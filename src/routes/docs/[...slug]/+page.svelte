<script lang="ts">
	import ContentBadges from '#lib/components/ContentBadges.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The club site's public repository, for the history and edit links
	const REPO = 'https://github.com/carrickdojo/carrickdojo-club';
	const file = $derived(`src/content/docs/${data.doc.slug}.md`);

	const day = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		});
</script>

<svelte:head>
	<title>{data.doc.title} | Docs | CarrickDojo Club</title>
	{#if data.doc.description}
		<meta name="description" content={data.doc.description} />
	{/if}
</svelte:head>

<article class="mx-auto prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">{data.doc.title}</h1>
	<ContentBadges doc={data.doc} />
	<data.content />
</article>

<footer class="mx-auto w-full max-w-prose border-t border-muted/30 p-6 text-sm text-muted">
	<p class="flex flex-wrap gap-x-4 gap-y-1">
		{#if data.doc.created}
			<span>Written <time datetime={data.doc.created}>{day(data.doc.created)}</time></span>
		{/if}
		{#if data.doc.updated && data.doc.updated !== data.doc.created}
			<span>Updated <time datetime={data.doc.updated}>{day(data.doc.updated)}</time></span>
		{/if}
		{#if data.doc.revisions}
			<span>Revisions {data.doc.revisions}</span>
		{/if}
	</p>
	<p class="mt-2 flex flex-wrap gap-x-4 gap-y-1">
		<a href="{REPO}/commits/main/{file}" class="hover:text-accent">View history</a>
		<a href="{REPO}/edit/main/{file}" class="hover:text-accent">Suggest a change</a>
	</p>
</footer>
