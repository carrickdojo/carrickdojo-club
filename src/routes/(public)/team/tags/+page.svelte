<script lang="ts">
	// The list of all tags, each with the number of docs pages that have it.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Tags | Docs | CarrickDojo Club</title>
	<meta name="description" content="Find docs pages by topic." />
</svelte:head>

<article class="prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">🏷️ Tags</h1>
	<p>Sections group pages by where they belong. Tags group them by topic, across sections.</p>
	<ul>
		{#each data.tags as tag (tag.slug)}
			<li>
				<a href={resolve('/(public)/team/tags/[tag]', { tag: tag.slug })}>{tag.icon} {tag.title}</a>
				<span class="text-muted-foreground">
					· {tag.count}
					{tag.count === 1 ? 'page' : 'pages'}
				</span>
			</li>
		{/each}
	</ul>
</article>
