<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Docs health | Docs | CarrickDojo Club</title>
	<meta name="description" content="Which docs pages need a person's attention." />
</svelte:head>

<article class="mx-auto prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">🩺 Docs health</h1>
	<p>Which of our {data.total} pages need a person's attention.</p>

	{#each data.groups as group (group.key)}
		<h2>{group.icon} {group.title} ({group.items.length})</h2>
		<p class="text-muted">{group.blurb}</p>
		{#if group.items.length === 0}
			<p>🎉 Nothing here.</p>
		{:else}
			<ul>
				{#each group.items as item (item.slug)}
					<li>
						{#if item.collection && item.name === 'index'}
							<a href={resolve('/[collection=collection]', { collection: item.collection })}>
								{item.title}
							</a>
						{:else if item.collection && item.name}
							<a
								href={resolve('/[collection=collection]/[slug]', {
									collection: item.collection,
									slug: item.name
								})}
							>
								{item.title}
							</a>
						{:else}
							<a href={resolve('/docs/[...slug]', { slug: item.slug })}>{item.title}</a>
						{/if}
						<span class="text-muted">· {item.detail}</span>
					</li>
				{/each}
			</ul>
		{/if}
	{/each}
</article>
