<script lang="ts">
	import { resolve } from '$app/paths';
	import ContentBadges from '#lib/components/ContentBadges.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const card =
		'block h-full rounded-lg border border-muted/30 p-4 no-underline hover:border-accent';
	const name = (slug: string) => slug.slice(data.config.slug.length + 1);
</script>

<svelte:head>
	<title>{data.index?.title ?? data.config.title} | CarrickDojo Club</title>
	<meta name="description" content={data.index?.description ?? data.config.description} />
</svelte:head>

<article class="mx-auto prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">{data.index?.title ?? data.config.title}</h1>
	{#if data.index && data.content}
		<ContentBadges doc={data.index} />
		<data.content />
	{:else}
		<p>{data.config.description}</p>
	{/if}
	{#if data.pages.length > 0}
		<ul class="not-prose mt-6 grid gap-4 sm:grid-cols-2">
			{#each data.pages as item (item.slug)}
				<li>
					<a
						href={resolve('/[collection=collection]/[slug]', {
							collection: data.config.slug,
							slug: name(item.slug)
						})}
						class={card}
					>
						<span class="text-2xl" aria-hidden="true">{item.icon ?? '📄'}</span>
						<span class="mt-2 block font-semibold">{item.title}</span>
						{#if item.description}
							<span class="mt-1 block text-sm text-muted">{item.description}</span>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</article>
