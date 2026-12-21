<script lang="ts">
	// The docs pages that have one tag, such as /team/tags/content.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.tag.title} | Tags | Docs | CarrickDojo Club</title>
	<meta name="description" content="Docs pages about {data.tag.title}." />
</svelte:head>

<article class="prose w-full p-6">
	<p class="mb-0 text-sm">
		<a href={resolve('/(public)/team/tags')}>← All tags</a>
	</p>
	<h1 class="mb-4 text-3xl font-bold">{data.tag.icon} {data.tag.title}</h1>
	{#if data.pages.length === 0}
		<p>No pages have this tag yet.</p>
	{:else}
		<ul>
			{#each data.pages as doc (doc.slug)}
				<li>
					<a href={resolve('/(public)/team/[...slug]', { slug: doc.name })}>{doc.title}</a>
					{#if doc.description}
						<span class="text-muted-foreground">· {doc.description}</span>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</article>
