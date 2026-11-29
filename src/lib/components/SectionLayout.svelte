<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import ContentPage from '#lib/components/ContentPage.svelte';
	import { pageForRoute, sectionConfig, sectionPages } from '#lib/content.ts';
	import { menuHeading, menuLink } from '#lib/ui.ts';
	import type { Snippet } from 'svelte';

	// The layout of an area such as 'safeguarding': a menu down the side, and each page's title,
	// badges and footer around its text. Each area's +layout.svelte uses this.
	let { area, children }: { area: string; children: Snippet } = $props();

	const title = $derived(sectionConfig(area)?.title ?? '');
	const current = $derived(pageForRoute(page.route.id));
	// The menu lists every page except the landing page, which is "Overview"
	const items = $derived(sectionPages(area).filter((item) => item.slug !== `${area}/index`));
</script>

{#snippet body()}
	{#if current}
		<ContentPage page={current} sectionTitle={title}>
			{@render children()}
		</ContentPage>
	{:else}
		{@render children()}
	{/if}
{/snippet}

{#if items.length === 0}
	{@render body()}
{:else}
	<div class="mx-auto flex w-full max-w-6xl flex-1 flex-col md:flex-row">
		<aside class="border-b border-muted/30 p-6 md:w-60 md:shrink-0 md:border-r md:border-b-0">
			<nav aria-label={title}>
				<h2 class={menuHeading}>{title}</h2>
				<ul class="space-y-0.5">
					<li>
						<a
							href={resolve(`/${area}` as '/')}
							aria-current={page.route.id === `/${area}` ? 'page' : undefined}
							class={menuLink}
						>
							Overview
						</a>
					</li>
					{#each items as item (item.slug)}
						<li>
							<a
								href={resolve(item.route as '/')}
								aria-current={item.slug === current?.slug ? 'page' : undefined}
								class={menuLink}
							>
								{item.menuTitle ?? item.title}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		</aside>

		<div class="min-w-0 flex-1">
			{@render body()}
		</div>
	</div>
{/if}
