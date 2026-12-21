<script lang="ts">
	import { resolve } from '$app/paths';
	import { sectionConfig, sectionPages } from '#lib/content.ts';

	// The landing page: a card for each page in src/content/safeguarding.
	// Only visible pages are listed. Unpublished ones appear only in `pnpm run dev`.
	const config = sectionConfig('safeguarding');
	const items = sectionPages('safeguarding');

	const card =
		'block h-full rounded-lg border border-muted-foreground/30 p-4 no-underline hover:border-primary';
</script>

<svelte:head>
	<title>{config?.title} | CarrickDojo Club</title>
	<meta name="description" content={config?.description} />
</svelte:head>

<article class="prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">{config?.title}</h1>
	<p>{config?.description}</p>
	{#if items.length > 0}
		<ul class="not-prose mt-6 grid gap-4 sm:grid-cols-2">
			{#each items as item (item.slug)}
				<li>
					<a href={resolve('/(public)/safeguarding/[slug]', { slug: item.name })} class={card}>
						<span class="text-2xl" aria-hidden="true">{item.icon ?? '📄'}</span>
						<span class="mt-2 block font-semibold">{item.title}</span>
						{#if item.description}
							<span class="mt-1 block text-sm text-muted-foreground">{item.description}</span>
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p>No pages are published yet. Please check back soon.</p>
	{/if}
</article>
