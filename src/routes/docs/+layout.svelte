<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import ContentPage from '#lib/components/ContentPage.svelte';
	import { docsNav, pageForRoute } from '#lib/content.ts';
	import { menuHeading, menuLink } from '#lib/ui.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The doc and section we're on, worked out from the route
	const current = $derived(pageForRoute(page.route.id));
	const section = $derived(docsNav.find((s) => s.slug === current?.section));

	const crumb = "before:mr-2 before:content-['/']";
</script>

<div class="mx-auto flex w-full max-w-6xl flex-1 flex-col md:flex-row">
	<aside class="border-b border-muted/30 p-6 md:w-60 md:shrink-0 md:border-r md:border-b-0">
		<nav aria-label="Docs">
			{#each docsNav as s (s.slug)}
				<h2 class={menuHeading}>{s.title}</h2>
				<ul class="space-y-0.5">
					{#each s.pages as doc (doc.slug)}
						<li>
							<a
								href={resolve(doc.route as '/')}
								aria-current={doc.slug === current?.slug ? 'page' : undefined}
								class={menuLink}
							>
								{doc.menuTitle ?? doc.title}
							</a>
						</li>
					{/each}
				</ul>
			{/each}
			<h2 class={menuHeading}>More</h2>
			<ul class="space-y-0.5">
				<li>
					<a
						href={resolve('/docs/health')}
						aria-current={page.url.pathname === '/docs/health' ? 'page' : undefined}
						class={menuLink}
					>
						🩺 Docs health
					</a>
				</li>
				<li>
					<a
						href={resolve('/docs/tags')}
						aria-current={page.url.pathname === '/docs/tags' ? 'page' : undefined}
						class={menuLink}
					>
						🏷️ Tags
					</a>
				</li>
			</ul>
		</nav>
	</aside>

	<div class="min-w-0 flex-1">
		{#if current && section}
			<nav aria-label="Breadcrumb" class="px-6 pt-6 text-sm text-muted">
				<ol class="flex flex-wrap gap-2">
					<li>
						<a href={resolve('/docs/start-here/welcome')} class="hover:text-accent"> Docs </a>
					</li>
					<li class={crumb}>{section.title}</li>
					<li class="{crumb} text-fg" aria-current="page">{current.title}</li>
				</ol>
			</nav>
		{/if}

		{#if current}
			<ContentPage page={current} sectionTitle="Docs">
				{@render children()}
			</ContentPage>
		{:else}
			{@render children()}
		{/if}
	</div>
</div>
