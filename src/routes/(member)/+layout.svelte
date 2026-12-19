<script lang="ts">
	// The frame for the member area: the sidebar on the left and the page beside it, between the
	// header and footer. The sidebar starts collapsed to icons. On a phone it becomes a panel,
	// opened by the button in the bar above the page.
	import { resolve } from '$app/paths';
	import AppSidebar from '#lib/components/AppSidebar.svelte';
	import ScrollMain from '#lib/components/ScrollMain.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	// The day the account will be deleted, written for people (Irish style)
	let deletionDay = $derived(
		data.deletion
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
<Sidebar.Provider open={data.sidebarOpen} class="relative h-full min-h-0">
	<AppSidebar
		canAward={data.canAward}
		canReview={data.canReview}
		canPublish={data.canPublish}
		isStaff={data.isStaff}
		canManageImages={data.canManageImages}
	/>
	<div class="flex min-w-0 flex-1 flex-col">
		<div class="flex items-center border-b border-muted/30 p-2 md:hidden print:hidden">
			<Sidebar.Trigger
				class="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground dark:hover:bg-sidebar-accent"
				aria-label="Open the menu"
			/>
		</div>
		{#if deletionDay}
			<p role="status" class="border-b border-red-600 bg-red-600/10 p-3 text-sm font-semibold">
				Your account will be deleted on {deletionDay}.
				<a href={resolve('/(member)/account')} class="underline">Change your mind</a>
			</p>
		{/if}
		<ScrollMain>
			{@render children()}
		</ScrollMain>
	</div>
</Sidebar.Provider>
