<script lang="ts">
	// The frame around Learn: a menu of sections and pages down the side, and breadcrumbs above the
	// page. The page itself is shown by [...slug]/+page.svelte.
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { pageByName, sectionNav } from '#lib/content.ts';
	import { menuHeading, menuLink } from '#lib/ui.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The page and section we're on, worked out from the address
	const learnNav = sectionNav('learn');
	const current = $derived(pageByName('learn', page.params.slug));
	const section = $derived(learnNav.find((s) => s.slug === current?.section));

	// Tailwind classes that put a '/' before each breadcrumb after the first
	const crumb = "before:mr-2 before:content-['/']";
</script>

<div class="mx-auto flex w-full max-w-page flex-1 flex-col md:flex-row">
	<aside
		class="border-b border-muted-foreground/30 p-6 md:w-60 md:shrink-0 md:border-r md:border-b-0"
	>
		<nav aria-label="Learn">
			{#each learnNav as s (s.slug)}
				<h2 class={menuHeading}>{s.title}</h2>
				<ul class="space-y-0.5">
					{#each s.pages as item (item.slug)}
						<li>
							<a
								href={resolve('/(public)/learn/[...slug]', { slug: item.name })}
								aria-current={item.slug === current?.slug ? 'page' : undefined}
								class={menuLink}
							>
								{item.menuTitle ?? item.title}
							</a>
						</li>
					{/each}
				</ul>
			{/each}
		</nav>
	</aside>

	<div class="min-w-0 flex-1">
		{#if current && section}
			<nav aria-label="Breadcrumb" class="px-6 pt-6 text-sm text-muted-foreground">
				<ol class="flex flex-wrap gap-2">
					<li>
						<a href={resolve('/(public)/learn/[...slug]', { slug: '' })} class="hover:text-primary">
							Learn
						</a>
					</li>
					<li class={crumb}>{section.title}</li>
					<li class="{crumb} text-foreground" aria-current="page">{current.title}</li>
				</ol>
			</nav>
		{/if}

		{@render children()}
	</div>
</div>
