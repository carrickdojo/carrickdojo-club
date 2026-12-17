<script lang="ts">
	// The sidebar for signed-in members. It starts collapsed to a strip of icons, and pointing at an
	// icon shows its name. To add a page to the sidebar, add a line to `items` below.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import AwardIcon from '@lucide/svelte/icons/award';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import UserIcon from '@lucide/svelte/icons/user';

	// The pages in the sidebar. To add one, add a line here: its name, an icon, and the route.
	const items = [
		{ title: 'Profile', icon: UserIcon, route: '/(member)/account/profile' },
		{ title: 'Belts', icon: AwardIcon, route: '/(member)/account/belts' },
		{ title: 'Achievements', icon: TrophyIcon, route: '/(member)/account/achievements' }
	] as const;
</script>

<!-- `absolute h-full` keeps the sidebar inside its row, between the header and footer -->
<Sidebar.Root collapsible="icon" aria-label="Your club" class="absolute h-full print:hidden">
	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each items as item (item.title)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton
								tooltipContent={item.title}
								isActive={page.route.id === item.route}
							>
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
