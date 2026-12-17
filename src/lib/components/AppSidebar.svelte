<script lang="ts">
	// The sidebar for signed-in members. It starts collapsed to a strip of icons, and pointing at an
	// icon shows its name. To add a page to the sidebar, add a line to `items` below.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import AwardIcon from '@lucide/svelte/icons/award';
	import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
	import MedalIcon from '@lucide/svelte/icons/medal';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import UserIcon from '@lucide/svelte/icons/user';

	// Does this member see the Award and Review entries? The layout works it out from the club's
	// rules and the member's roles.
	let { canAward, canReview }: { canAward: boolean; canReview: boolean } = $props();

	// The pages in the sidebar. To add one, add a line here: its name, an icon and the route.
	// `forAwarders` shows it only to people who may give out awards, and `forReviewers` only to
	// people who can review pages. `nested` also highlights it on
	// the pages inside it (such as the page for one member).
	const items = [
		{
			title: 'Profile',
			icon: UserIcon,
			route: '/(member)/mise',
			forAwarders: false,
			forReviewers: false,
			nested: false
		},
		{
			title: 'Belts',
			icon: AwardIcon,
			route: '/(member)/mise/belts',
			forAwarders: false,
			forReviewers: false,
			nested: false
		},
		{
			title: 'Achievements',
			icon: TrophyIcon,
			route: '/(member)/mise/achievements',
			forAwarders: false,
			forReviewers: false,
			nested: false
		},
		{
			title: 'Award',
			icon: MedalIcon,
			route: '/(member)/mentor/award',
			forAwarders: true,
			forReviewers: false,
			nested: true
		},
		{
			title: 'Review',
			icon: ClipboardCheckIcon,
			route: '/(member)/review',
			forAwarders: false,
			forReviewers: true,
			nested: true
		}
	] as const;

	const visible = $derived(
		items.filter((item) => (!item.forAwarders || canAward) && (!item.forReviewers || canReview))
	);

	const isCurrent = (item: (typeof items)[number]) =>
		page.route.id === item.route || (item.nested && page.route.id?.startsWith(item.route + '/'));
</script>

<!-- `absolute h-full` keeps the sidebar inside its row, between the header and footer -->
<Sidebar.Root collapsible="icon" aria-label="Your club" class="absolute h-full print:hidden">
	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each visible as item (item.title)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton tooltipContent={item.title} isActive={isCurrent(item)}>
								{#snippet child({ props })}
									<a href={resolve(item.route)} {...props}>
										<item.icon />
										<span>{item.title}</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton
					tooltipContent="Account"
					isActive={page.route.id === '/(member)/account'}
				>
					{#snippet child({ props })}
						<a href={resolve('/(member)/account')} {...props}>
							<SettingsIcon />
							<span>Account</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
		<!-- On a phone the button is in the top bar instead -->
		<!-- The classes swap the button's hover colour for the sidebar's own, because shadcn's
		 `muted` colour is a text grey in our theme (see AGENTS.md) -->
		<Sidebar.Trigger
			class="hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:inline-flex dark:hover:bg-sidebar-accent"
			aria-label="Open or close the sidebar"
		/>
	</Sidebar.Footer>
</Sidebar.Root>
