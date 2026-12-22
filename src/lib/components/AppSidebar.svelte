<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The sidebar for signed-in members. Open, it is a list of coloured categories (Me, Make, Learn,
	// Sessions, Mentor and Club), each with its items and sometimes sub-categories, and a Recent row
	// on top once the member has been about. Collapsed to a strip, it shows one round coloured button
	// per category, which opens that category's items in a small panel. The categories and items are
	// data in `src/lib/nav.ts`: to add a tool, add one item there.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import NavFlyout from '#lib/components/NavFlyout.svelte';
	import NavIcon from '#lib/components/NavIcon.svelte';
	import NavLink from '#lib/components/NavLink.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { useSidebar } from '#lib/components/ui/sidebar/index.js';
	import {
		COLOURS,
		RECENT,
		currentItem,
		itemsOf,
		visibleNav,
		type NavGroup,
		type NavItem
	} from '#lib/nav.ts';
	import { recent } from '#lib/nav-recent.svelte.ts';

	// What this member may see. The layout works it out from the club's rules and their roles.
	let {
		canAward,
		canReview,
		canPublish,
		isStaff,
		canManageImages,
		canReviewSounds,
		canManageSounds
	}: {
		canAward: boolean;
		canReview: boolean;
		canPublish: boolean;
		isStaff: boolean;
		canManageImages: boolean;
		canReviewSounds: boolean;
		canManageSounds: boolean;
	} = $props();

	const sidebar = useSidebar();
	const categories = $derived(
		visibleNav({
			canAward,
			canReview,
			canPublish,
			isStaff,
			canManageImages,
			canReviewSounds,
			canManageSounds
		})
	);
	const current = $derived(
		currentItem(categories, page.route.id, page.url.searchParams.get('new'))
	);
	const byId = $derived(new Map(categories.flatMap(itemsOf).map((item) => [item.id, item])));
	// The last few pages used, not counting the one you are on
	const recentItems = $derived(
		recent.ids
			.filter((id) => id !== current?.id)
			.map((id) => byId.get(id))
			.filter((item): item is NavItem => item !== undefined)
			.slice(0, 4)
	);
	const recentGroups = $derived<NavGroup[]>([{ items: recentItems }]);
	const collapsed = $derived(sidebar.state === 'collapsed' && !sidebar.isMobile);
	// Which round button's panel is open (only one at a time)
	let openId = $state<string>();

	// Reads the saved list once, then adds each page the member visits to it. This only runs in the
	// browser, after the page is shown, so the server never needs to know it.
	let loaded = false;
	$effect(() => {
		const here = current?.id;
		untrack(() => {
			if (!loaded) {
				loaded = true;
				recent.load();
			}
			if (here) recent.visit(here);
		});
	});

	// A panel closes when the member goes to another page
	$effect(() => {
		void page.url.href;
		untrack(() => (openId = undefined));
	});

	const toggle = (id: string) => () => (openId = openId === id ? undefined : id);
	const close = () => (openId = undefined);
</script>

<!-- `absolute h-full` keeps the sidebar inside its row, between the header and footer -->
<Sidebar.Root collapsible="icon" aria-label="Your club" class="absolute h-full print:hidden">
	<Sidebar.Content>
		{#if collapsed}
			<ul class="flex flex-col items-center gap-3 py-3">
				{#if recentItems.length > 0}
					<li>
						<NavFlyout
							title={RECENT.title}
							icon={RECENT.icon}
							colour={RECENT.colour}
							groups={recentGroups}
							currentId={current?.id}
							open={openId === RECENT.id}
							ontoggle={toggle(RECENT.id)}
							onclose={close}
						/>
					</li>
				{/if}
				{#each categories as category (category.id)}
					<li>
						<NavFlyout
							title={category.title}
							icon={category.icon}
							colour={category.colour}
							groups={category.groups}
							currentId={current?.id}
							open={openId === category.id}
							ontoggle={toggle(category.id)}
							onclose={close}
						/>
					</li>
				{/each}
			</ul>
		{:else}
			{#if recentItems.length > 0}
				<Sidebar.Group class="border-l-4 {COLOURS[RECENT.colour].edge}">
					<Sidebar.GroupLabel class="gap-2 {COLOURS[RECENT.colour].text}">
						<NavIcon name={RECENT.icon} />
						{RECENT.title}
					</Sidebar.GroupLabel>
					<Sidebar.GroupContent>
						<Sidebar.Menu>
							{#each recentItems as item (item.id)}
								<Sidebar.MenuItem>
									<Sidebar.MenuButton tooltipContent={item.title}>
										{#snippet child({ props })}
											<NavLink {item} {...props}>
												<NavIcon name={item.icon} class="{COLOURS[RECENT.colour].text} size-4" />
												<span>{item.title}</span>
											</NavLink>
										{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
							{/each}
						</Sidebar.Menu>
					</Sidebar.GroupContent>
				</Sidebar.Group>
			{/if}
			{#each categories as category (category.id)}
				{@const look = COLOURS[category.colour]}
				<Sidebar.Group class="border-l-4 {look.edge}">
					<Sidebar.GroupLabel class="gap-2 {look.text}">
						<NavIcon name={category.icon} />
						{category.title}
					</Sidebar.GroupLabel>
					<Sidebar.GroupContent>
						{#each category.groups as group (group.title ?? 'main')}
							{#if group.title}
								<p class="px-3 pt-2 pb-1 text-xs font-semibold text-sidebar-foreground/60">
									{group.title}
								</p>
							{/if}
							<Sidebar.Menu>
								{#each group.items as item (item.id)}
									<Sidebar.MenuItem>
										<Sidebar.MenuButton
											tooltipContent={item.title}
											isActive={item.id === current?.id}
										>
											{#snippet child({ props })}
												<NavLink {item} {...props}>
													<NavIcon name={item.icon} class="{look.text} size-4" />
													<span>{item.title}</span>
												</NavLink>
											{/snippet}
										</Sidebar.MenuButton>
									</Sidebar.MenuItem>
								{/each}
							</Sidebar.Menu>
						{/each}
					</Sidebar.GroupContent>
				</Sidebar.Group>
			{/each}
		{/if}
	</Sidebar.Content>

	<Sidebar.Footer class={collapsed ? 'items-center gap-3' : ''}>
		{#if collapsed}
			<!-- The same round coloured button as the categories -->
			<a
				href={resolve('/(member)/account')}
				aria-label="Account"
				title="Account"
				aria-current={page.route.id === '/(member)/account' ? 'page' : undefined}
				class="flex size-9 items-center justify-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 {COLOURS
					.me.dot} {page.route.id === '/(member)/account'
					? 'ring-2 ring-foreground ring-offset-2 ring-offset-sidebar'
					: ''}"
			>
				<SetIcon name="settings" class="size-5" />
			</a>
		{:else}
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton
						tooltipContent="Account"
						isActive={page.route.id === '/(member)/account'}
					>
						{#snippet child({ props })}
							<a href={resolve('/(member)/account')} {...props}>
								<SetIcon name="settings" class={COLOURS.me.text} />
								<span>Account</span>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		{/if}
		<!-- On a phone the button is in the top bar instead -->
		<!-- The hover colours are the sidebar's own -->
		<Sidebar.Trigger
			class="hidden size-9 rounded-full border-2 border-muted-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:inline-flex dark:hover:bg-sidebar-accent"
			aria-label="Open or close the sidebar"
		/>
	</Sidebar.Footer>
</Sidebar.Root>
