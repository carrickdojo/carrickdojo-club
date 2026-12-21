<script lang="ts">
	// The menu down the side of every safeguarding page, with the page content beside it.
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { sectionConfig, sectionPages } from '#lib/content.ts';
	import { menuHeading, menuLink } from '#lib/ui.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const title = sectionConfig('safeguarding')?.title ?? 'Safeguarding';
	// Only visible pages appear in the menu: published ones on the live site, all in `pnpm run dev`
	const items = sectionPages('safeguarding');
</script>

<div class="mx-auto flex w-full max-w-page flex-1 flex-col md:flex-row">
	<aside
		class="border-b border-muted-foreground/30 p-6 md:w-60 md:shrink-0 md:border-r md:border-b-0"
	>
		<nav aria-label={title}>
			<h2 class={menuHeading}>{title}</h2>
			<ul class="space-y-0.5">
				<li>
					<a
						href={resolve('/(public)/safeguarding')}
						aria-current={page.route.id === '/(public)/safeguarding' ? 'page' : undefined}
						class={menuLink}
					>
						Overview
					</a>
				</li>
				{#each items as item (item.slug)}
					<li>
						<a
							href={resolve('/(public)/safeguarding/[slug]', { slug: item.name })}
							aria-current={page.params.slug === item.name ? 'page' : undefined}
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
		{@render children()}
	</div>
</div>
