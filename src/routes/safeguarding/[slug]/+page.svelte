<script lang="ts">
	import { resolve } from '$app/paths';
	import DocBadges from '#lib/components/DocBadges.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The club site's public repository, for the history link
	const REPO = 'https://github.com/carrickdojo/carrickdojo-club';
	const file = $derived(`src/content/${data.page.slug}.md`);

	const day = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		});
</script>

<svelte:head>
	<title>{data.page.title} | Safeguarding | CarrickDojo Club</title>
	{#if data.page.description}
		<meta name="description" content={data.page.description} />
	{/if}
</svelte:head>

<article class="mx-auto prose w-full p-6">
	<p class="mb-0 text-sm">
		<a href={resolve('/safeguarding')}>← Safeguarding</a>
	</p>
	<h1 class="mb-4 text-3xl font-bold">{data.page.title}</h1>
	<DocBadges doc={data.page} />
	<data.content />
</article>

<footer class="mx-auto w-full max-w-prose border-t border-muted/30 p-6 text-sm text-muted">
	<p class="flex flex-wrap gap-x-4 gap-y-1">
		{#if data.page.updated}
			<span>Updated <time datetime={data.page.updated}>{day(data.page.updated)}</time></span>
		{/if}
		<a href="{REPO}/commits/main/{file}" class="hover:text-accent">View history</a>
	</p>
</footer>
