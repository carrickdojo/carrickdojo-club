<script lang="ts">
	// The frame round a page: the sidebar on the left and the page beside it, between the header and
	// footer. The sidebar starts collapsed to icons. On a phone it becomes a panel, opened by the
	// button in the bar above the page. The member area's layout always has the sidebar's data. The
	// public pages' layout has none until the site has said who is signed in, so it uses this frame
	// for everyone: without data there is no sidebar (and, for a browser that was signed in last
	// time, a grey skeleton holds its place), and the page itself never moves, so it is not drawn
	// again when the sidebar arrives.
	import { resolve } from '$app/paths';
	import AppSidebar from '#lib/components/AppSidebar.svelte';
	import ScrollMain from '#lib/components/ScrollMain.svelte';
	import SidebarSkeleton from '#lib/components/SidebarSkeleton.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { SidebarData } from '#lib/server/sidebar.ts';
	import type { Snippet } from 'svelte';

	let { data, children }: { data?: SidebarData; children: Snippet } = $props();

	// Ctrl+B opens and closes the sidebar, and remembers it in a cookie. With no sidebar (a visitor who
	// is not signed in) it must do nothing, so the cookie is only ever set for signed-in members.
	// This listener sees the key first (the capture phase) and stops it before the sidebar's own.
	$effect(() => {
		if (data) return;
		const stop = (event: KeyboardEvent) => {
			if (event.key.toLowerCase() === 'b' && (event.ctrlKey || event.metaKey)) {
				event.stopPropagation();
			}
		};
		window.addEventListener('keydown', stop, true);
		return () => window.removeEventListener('keydown', stop, true);
	});

	// The day the account will be deleted, written for people (Irish style)
	let deletionDay = $derived(
		data?.deletion
			? new Date(data.deletion).toLocaleDateString('en-IE', {
					day: 'numeric',
					month: 'long',
					year: 'numeric',
					timeZone: 'Europe/Dublin'
				})
			: undefined
	);
</script>

<!-- `open` only sets the starting state. After that the sidebar looks after itself and the cookie.
     The classes keep the sidebar inside this row, instead of covering the whole window. -->
<Sidebar.Provider open={data?.sidebarOpen ?? false} class="relative h-full min-h-0">
	{#if data}
		<AppSidebar
			canAward={data.canAward}
			canReview={data.canReview}
			canPublish={data.canPublish}
			isStaff={data.isStaff}
			canManageImages={data.canManageImages}
			canReviewSounds={data.canReviewSounds}
			canManageSounds={data.canManageSounds}
		/>
	{:else}
		<SidebarSkeleton />
	{/if}
	<div class="flex min-w-0 flex-1 flex-col">
		{#if data}
			<div class="flex items-center border-b border-muted-foreground/30 p-2 md:hidden print:hidden">
				<Sidebar.Trigger
					class="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground dark:hover:bg-sidebar-accent"
					aria-label="Open the menu"
				/>
			</div>
		{:else}
			<!-- Holds the place of that bar on a phone (see layout.css) -->
			<div
				class="member-bar h-11 shrink-0 border-b border-muted-foreground/30 print:hidden"
				aria-hidden="true"
			></div>
		{/if}
		{#if deletionDay}
			<p
				role="status"
				class="border-b border-destructive bg-destructive/10 p-3 text-sm font-semibold"
			>
				Your account will be deleted on {deletionDay}.
				<a href={resolve('/(member)/account')} class="underline">Change your mind</a>
			</p>
		{/if}
		<ScrollMain>
			{@render children()}
		</ScrollMain>
	</div>
</Sidebar.Provider>
