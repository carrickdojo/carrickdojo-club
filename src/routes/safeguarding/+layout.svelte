<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { safeguarding } from '#lib/docs.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const name = (slug: string) => slug.replace('safeguarding/', '');
	const linkClass =
		'hover:text-accent aria-[current=page]:font-semibold aria-[current=page]:text-accent';
</script>

<div class="mx-auto flex w-full max-w-6xl flex-1 flex-col md:flex-row">
	<aside class="border-b border-muted/30 p-6 md:w-60 md:shrink-0 md:border-r md:border-b-0">
		<nav aria-label="Safeguarding">
			<ul class="space-y-1">
				<li>
					<a
						href={resolve('/safeguarding')}
						aria-current={page.url.pathname === '/safeguarding' ? 'page' : undefined}
						class={linkClass}
					>
						Safeguarding
					</a>
				</li>
				{#each safeguarding as item (item.slug)}
					<li>
						<a
							href={resolve('/safeguarding/[slug]', { slug: name(item.slug) })}
							aria-current={page.params.slug === name(item.slug) ? 'page' : undefined}
							class={linkClass}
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
