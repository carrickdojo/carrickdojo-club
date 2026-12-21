<script lang="ts">
	// The menu down the side of every courses page, with the page content beside it. Each course is
	// a group that opens to show its own page and the pages that belong to it, such as the guides.
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { sectionConfig, type Page } from '#lib/content.ts';
	import { courses, type Course } from '#lib/courses.ts';
	import { menuHeading, menuLink } from '#lib/ui.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const title = sectionConfig('courses')?.title ?? 'Courses';
	// Only visible pages appear in the menu: published ones on the live site, all in `pnpm run dev`
	const items = courses();

	// The words shown in the menu for a page: its short menu title if it has one
	const label = (item: Page) => item.menuTitle ?? item.title;

	// True when the page being shown is the course's own page or one of its parts (its group is open)
	const isInside = (course: Course) =>
		page.params.slug === course.page.name ||
		course.parts.some((part) => part.name === page.params.slug);

	// Tailwind classes for a course's name (click it to open or close the group) and for the
	// indented list of pages inside the group
	const groupName = `${menuLink} cursor-pointer`;
	const groupPages = 'ml-3 border-l border-muted-foreground/30 pl-2';
</script>

<!-- One link in the menu, marked with aria-current when it is the page being shown -->
{#snippet pageLink(item: Page, text: string)}
	<a
		href={resolve('/(public)/courses/[slug]', { slug: item.name })}
		aria-current={page.params.slug === item.name ? 'page' : undefined}
		class={menuLink}
	>
		{text}
	</a>
{/snippet}

<div class="mx-auto flex w-full max-w-page flex-1 flex-col md:flex-row">
	<aside
		class="border-b border-muted-foreground/30 p-6 md:w-60 md:shrink-0 md:border-r md:border-b-0"
	>
		<nav aria-label={title}>
			<h2 class={menuHeading}>{title}</h2>
			<ul class="space-y-0.5">
				<li>
					<a
						href={resolve('/(public)/courses')}
						aria-current={page.route.id === '/(public)/courses' ? 'page' : undefined}
						class={menuLink}
					>
						Overview
					</a>
				</li>
				{#each items as course (course.page.slug)}
					<li>
						{#if course.parts.length > 0}
							<details open={isInside(course)}>
								<summary class={groupName}>{label(course.page)}</summary>
								<ul class={groupPages}>
									<li>{@render pageLink(course.page, 'Overview')}</li>
									{#each course.parts as part (part.slug)}
										<li>{@render pageLink(part, label(part))}</li>
									{/each}
								</ul>
							</details>
						{:else}
							{@render pageLink(course.page, label(course.page))}
						{/if}
					</li>
				{/each}
			</ul>
		</nav>
	</aside>

	<div class="min-w-0 flex-1">
		{@render children()}
	</div>
</div>
