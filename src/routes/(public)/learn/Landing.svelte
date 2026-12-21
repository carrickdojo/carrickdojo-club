<script lang="ts">
	// The front page of Learn: each section with a link to each of its published pages. Unpublished
	// pages appear only in `pnpm run dev`.
	import { resolve } from '$app/paths';
	import { sectionConfig, sectionNav } from '#lib/content.ts';

	const config = sectionConfig('learn');
	const nav = sectionNav('learn');
</script>

<svelte:head>
	<title>{config?.title} | CarrickDojo Club</title>
	<meta name="description" content={config?.description} />
</svelte:head>

<article class="prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">{config?.title}</h1>
	<p>{config?.description}</p>
	{#each nav as section (section.slug)}
		<h2>{section.title}</h2>
		<ul>
			{#each section.pages as item (item.slug)}
				<li>
					<a href={resolve('/(public)/learn/[...slug]', { slug: item.name })}>{item.title}</a>
					{#if item.description}
						<span class="text-muted-foreground"> - {item.description}</span>
					{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<p>No pages are published yet. Please check back soon.</p>
	{/each}
</article>
