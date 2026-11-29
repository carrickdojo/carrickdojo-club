<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const card = 'block h-full rounded-lg border border-muted/30 p-4 no-underline hover:border-accent';
</script>

<svelte:head>
	<title>Safeguarding | CarrickDojo Club</title>
	<meta name="description" content="How CarrickDojo keeps children safe." />
</svelte:head>

<article class="mx-auto prose w-full p-6">
	<h1 class="mb-4 text-3xl font-bold">Safeguarding</h1>
	<p>How CarrickDojo keeps children safe.</p>
	<ul class="not-prose mt-6 grid gap-4 sm:grid-cols-2">
		{#each data.pages as item (item.slug)}
			<li>
				<a
					href={resolve('/safeguarding/[slug]', { slug: item.slug.replace('safeguarding/', '') })}
					class={card}
				>
					<span class="text-2xl" aria-hidden="true">{item.icon ?? '🛡️'}</span>
					<span class="mt-2 block font-semibold">{item.title}</span>
					{#if item.description}
						<span class="mt-1 block text-sm text-muted">{item.description}</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</article>
