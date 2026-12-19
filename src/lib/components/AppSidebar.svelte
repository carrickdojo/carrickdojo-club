<script lang="ts">
	// The sidebar for signed-in members. It starts collapsed to a strip of icons, and pointing at an
	// icon shows its name. To add a page to the sidebar, add a line to `items` below.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import AwardIcon from '@lucide/svelte/icons/award';
	import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
	import FolderIcon from '@lucide/svelte/icons/folder';
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import KeyboardIcon from '@lucide/svelte/icons/keyboard';
	import ImageIcon from '@lucide/svelte/icons/image';
	import ImagesIcon from '@lucide/svelte/icons/images';
	import SendIcon from '@lucide/svelte/icons/send';
	import PresentationIcon from '@lucide/svelte/icons/presentation';
	import MedalIcon from '@lucide/svelte/icons/medal';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import SmileIcon from '@lucide/svelte/icons/smile';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import UserIcon from '@lucide/svelte/icons/user';

	// Does this member see the Award and Review entries? The layout works it out from the club's
	// rules and the member's roles.
	let {
		canAward,
		canReview,
		canPublish,
		isStaff,
		canManageImages
	}: {
		canAward: boolean;
		canReview: boolean;
		canPublish: boolean;
		isStaff: boolean;
		canManageImages: boolean;
	} = $props();

	// The pages in the sidebar. To add one, add a line here: its name, an icon and the route.
	// `forAwarders` shows it only to people who may give out awards, `forReviewers` only to
	// people who can review pages, `forPublishers` only to the webmaster, and `forCurators` only to Image curators. `nested` also highlights it on
	// the pages inside it (such as the page for one member).
	const items = [
		{
			title: 'Profile',
			icon: UserIcon,
			route: '/(member)/mise',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: false
		},
		{
			title: 'Avatar',
			icon: SmileIcon,
			route: '/(member)/avatar',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: false
		},
		{
			title: 'Belts',
			icon: AwardIcon,
			route: '/(member)/mise/belts',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: false
		},
		{
			title: 'Achievements',
			icon: TrophyIcon,
			route: '/(member)/mise/achievements',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: false
		},
		{
			title: 'Projects',
			icon: FolderIcon,
			route: '/(member)/projects',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Typing',
			icon: KeyboardIcon,
			route: '/(member)/typing',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Images',
			icon: ImageIcon,
			route: '/(member)/images',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Award',
			icon: MedalIcon,
			route: '/(member)/mentor/award',
			forAwarders: true,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Handed in',
			icon: InboxIcon,
			route: '/(member)/mentor/submissions',
			forAwarders: true,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Present',
			icon: PresentationIcon,
			route: '/(member)/mentor/present',
			forAwarders: true,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Manage pictures',
			icon: ImagesIcon,
			route: '/(member)/images/manage',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: false,
			forCurators: true,
			nested: true
		},
		{
			title: 'All avatars',
			icon: ShieldCheckIcon,
			route: '/(member)/staff/avatars',
			forAwarders: false,
			forReviewers: false,
			forStaff: true,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Review',
			icon: ClipboardCheckIcon,
			route: '/(member)/review',
			forAwarders: false,
			forReviewers: true,
			forStaff: false,
			forPublishers: false,
			forCurators: false,
			nested: true
		},
		{
			title: 'Publish',
			icon: SendIcon,
			route: '/(member)/publish',
			forAwarders: false,
			forReviewers: false,
			forStaff: false,
			forPublishers: true,
			forCurators: false,
			nested: true
		}
	] as const;

	const visible = $derived(
		items.filter(
			(item) =>
				(!item.forAwarders || canAward) &&
				(!item.forReviewers || canReview) &&
				(!item.forStaff || isStaff) &&
				(!item.forPublishers || canPublish) &&
				(!item.forCurators || canManageImages)
		)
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
