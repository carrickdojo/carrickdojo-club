<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Safeguarding | CarrickDojo Club</title>
	<meta name="description" content="How CarrickDojo keeps children safe." />
</svelte:head>

<article class="mx-auto prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">Safeguarding</h1>
	<ul>
		{#each data.pages as page (page.slug)}
			<li>
				<a href={resolve('/safeguarding/[slug]', { slug: page.slug.replace('safeguarding/', '') })}>
					{page.title}
				</a>
				{#if page.description}
					<span class="text-muted">· {page.description}</span>
				{/if}
			</li>
		{/each}
	</ul>
</article>
