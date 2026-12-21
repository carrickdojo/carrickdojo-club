<script lang="ts">
	// One round, coloured button in the collapsed sidebar. Pressing it opens a small panel beside it
	// with that category's items (grouped by sub-category), like Scratch's block categories. It is a
	// plain show-and-hide button (aria-expanded), not a menu: Tab moves into the panel, Esc or a click
	// elsewhere closes it and a click on a link closes it too. The panel is `fixed` so the sidebar's
	// edges don't cut it off.
	import NavIcon from '#lib/components/NavIcon.svelte';
	import NavLink from '#lib/components/NavLink.svelte';
	import { sound } from '#lib/sound.svelte.ts';
	import { COLOURS, type ColourId, type IconKey, type NavGroup } from '#lib/nav.ts';

	let {
		title,
		icon,
		colour,
		groups,
		currentId,
		open,
		ontoggle,
		onclose
	}: {
		title: string;
		icon: IconKey;
		colour: ColourId;
		groups: NavGroup[];
		currentId: string | undefined;
		open: boolean;
		ontoggle: () => void;
		onclose: () => void;
	} = $props();

	const look = $derived(COLOURS[colour]);
	const hasCurrent = $derived(
		groups.some((group) => group.items.some((item) => item.id === currentId))
	);
	let button: HTMLButtonElement | undefined = $state();
	let panel: HTMLElement | undefined = $state();
	let top = $state(0);
	let left = $state(0);

	function toggle() {
		sound.play('menus', 'pop-small', 0.35);
		if (!open && button) {
			const box = button.getBoundingClientRect();
			top = box.top;
			left = box.right + 8;
		}
		ontoggle();
	}

	function keydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') {
			onclose();
			button?.focus();
		}
	}

	function clicked(event: MouseEvent) {
		const target = event.target as Node;
		if (open && !panel?.contains(target) && !button?.contains(target)) onclose();
	}
</script>

<svelte:window onkeydown={keydown} onclick={clicked} />

<button
	bind:this={button}
	type="button"
	onclick={toggle}
	aria-expanded={open}
	aria-label={title}
	{title}
	class="flex size-9 items-center justify-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 {look.dot} {hasCurrent
		? 'ring-2 ring-foreground ring-offset-2 ring-offset-sidebar'
		: ''}"
>
	<NavIcon name={icon} class="size-5" />
</button>

{#if open}
	<nav
		bind:this={panel}
		aria-label={title}
		class="fixed z-50 max-h-[80vh] min-w-52 overflow-y-auto rounded-lg border-2 border-l-8 bg-background p-2 text-foreground shadow-xl {look.edge} border-muted-foreground/40"
		style:top="{top}px"
		style:left="{left}px"
	>
		<p class="flex items-center gap-2 px-2 pb-1 text-sm font-bold uppercase {look.text}">
			<NavIcon name={icon} class="size-4" />
			{title}
		</p>
		{#each groups as group (group.title ?? 'main')}
			{#if group.title}
				<p class="px-2 pt-2 text-xs font-semibold text-muted-foreground">{group.title}</p>
			{/if}
			<ul>
				{#each group.items as item (item.id)}
					<li>
						<NavLink
							{item}
							onclick={onclose}
							aria-current={item.id === currentId ? 'page' : undefined}
							class="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-muted-foreground/15 {item.id ===
							currentId
								? `font-bold ${look.soft}`
								: ''}"
						>
							<NavIcon name={item.icon} class="size-4 shrink-0 {look.text}" />
							{item.title}
						</NavLink>
					</li>
				{/each}
			</ul>
		{/each}
	</nav>
{/if}
