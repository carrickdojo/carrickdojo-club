<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { collectionPages } from '#lib/content.ts';
	import { menuHeading, menuLink } from '#lib/ui.ts';
	import { collections } from '../../content/collections';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const collection = $derived(page.params.collection ?? '');
	const title = $derived(collections.find((item) => item.slug === collection)?.title ?? '');
	// The menu lists every page except the landing page, which is "Overview"
	const items = $derived(
		collectionPages(collection).filter((item) => item.slug !== `${collection}/index`)
	);
	const name = (slug: string) => slug.slice(collection.length + 1);
</script>

{#if items.length === 0}
	{@render children()}
{:else}
	<div class="mx-auto flex w-full max-w-6xl flex-1 flex-col md:flex-row">
		<aside class="border-b border-muted/30 p-6 md:w-60 md:shrink-0 md:border-r md:border-b-0">
			<nav aria-label={title}>
				<h2 class={menuHeading}>{title}</h2>
				<ul class="space-y-0.5">
					<li>
						<a
							href={resolve('/[collection=collection]', { collection })}
							aria-current={page.params.slug ? undefined : 'page'}
							class={menuLink}
						>
							Overview
						</a>
					</li>
					{#each items as item (item.slug)}
						<li>
							<a
								href={resolve('/[collection=collection]/[slug]', {
									collection,
									slug: name(item.slug)
								})}
								aria-current={page.params.slug === name(item.slug) ? 'page' : undefined}
								class={menuLink}
							>
								{item.title}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		</aside>

		<div class="min-w-0 flex-1">
			{@render children()}
		</div>
	</div>
{/if}
