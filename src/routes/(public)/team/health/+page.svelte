<script lang="ts">
	// The docs health page: lists of pages that need a person's attention, from +page.server.ts.
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Each area has its own address for a page
	const link = (item: { area: string; slug: string; name: string }) => {
		if (item.area === 'team') return resolve('/(public)/team/[...slug]', { slug: item.name });
		if (item.area === 'learn') return resolve('/(public)/learn/[...slug]', { slug: item.name });
		if (item.area === 'courses') return resolve('/(public)/courses/[slug]', { slug: item.name });
		if (item.area === 'safeguarding')
			return resolve('/(public)/safeguarding/[slug]', { slug: item.name });
		if (item.area === 'charter') return resolve('/(public)/charter');
		if (item.area === 'privacy') return resolve('/(public)/privacy');
		if (item.area === 'about') return resolve('/(public)/about');
		return resolve('/(public)');
	};
</script>

<svelte:head>
	<title>Docs health | Docs | CarrickDojo Club</title>
	<meta name="description" content="Which docs pages need a person's attention." />
</svelte:head>

<article class="prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">🩺 Docs health</h1>
	<p>Which of our {data.total} pages need a person's attention.</p>

	{#each data.groups as group (group.key)}
		<h2>{group.icon} {group.title} ({group.items.length})</h2>
		<p class="text-muted-foreground">{group.blurb}</p>
		{#if group.items.length === 0}
			<p>🎉 Nothing here.</p>
		{:else}
			<ul>
				{#each group.items as item (item.slug)}
					<li>
						<a href={link(item)}>{item.title}</a>
						<span class="text-muted-foreground">· {item.detail}</span>
					</li>
				{/each}
			</ul>
		{/if}
	{/each}
</article>
