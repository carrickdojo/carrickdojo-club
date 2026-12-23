<script lang="ts">
	// Draws the menu that `own-menu.svelte.ts` opens: a small list at the pointer, in the same look
	// as the other right-click menus. Put one of these on a page that uses `ownMenu`. Up and down
	// move, Enter chooses, Escape or a press outside closes it.
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { closeOwnMenu, ownMenuState } from '#lib/own-menu.svelte.ts';

	let list = $state<HTMLElement>();
	let width = $state(0);
	let height = $state(0);
	const menu = $derived(ownMenuState.open);
	// Keeps the menu on the screen
	const left = $derived(menu ? Math.max(4, Math.min(menu.x, window.innerWidth - width - 4)) : 0);
	const top = $derived(menu ? Math.max(4, Math.min(menu.y, window.innerHeight - height - 4)) : 0);

	const buttons = (): HTMLButtonElement[] =>
		list ? [...list.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')] : [];

	$effect(() => {
		if (menu) queueMicrotask(() => buttons()[0]?.focus());
	});

	function keydown(event: KeyboardEvent): void {
		if (!menu) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeOwnMenu();
			return;
		}
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		const all = buttons();
		const at = all.indexOf(document.activeElement as HTMLButtonElement);
		const next = (at + (event.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length;
		all[next]?.focus();
	}
	function choose(action: () => void): void {
		closeOwnMenu();
		action();
	}
</script>

<svelte:window
	onkeydown={keydown}
	onpointerdown={(event: PointerEvent) => {
		if (menu && list && !list.contains(event.target as Node)) closeOwnMenu();
	}}
	onblur={closeOwnMenu}
	onresize={closeOwnMenu}
/>

{#if menu}
	<div
		bind:this={list}
		bind:clientWidth={width}
		bind:clientHeight={height}
		role="menu"
		aria-label={menu.label}
		tabindex="-1"
		oncontextmenu={(event) => event.preventDefault()}
		style:left="{left}px"
		style:top="{top}px"
		class="fixed z-50 max-h-[80vh] min-w-56 overflow-y-auto rounded-2xl border border-muted-foreground/30 bg-background p-1.5 text-sm text-foreground shadow-xl"
	>
		{#each menu.entries as entry, index (index)}
			{#if entry === 'separator'}
				<div class="-mx-1.5 my-1.5 h-px bg-muted-foreground/25" role="separator"></div>
			{:else if 'heading' in entry}
				<div
					class="px-2.5 pt-1.5 pb-1 text-[11px] font-bold tracking-wide text-muted-foreground uppercase"
				>
					{entry.heading}
				</div>
			{:else}
				<button
					type="button"
					role="menuitem"
					disabled={entry.off}
					onclick={() => choose(entry.action)}
					class="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left font-semibold outline-none hover:bg-muted focus-visible:bg-muted disabled:opacity-40 {entry.danger
						? 'text-destructive'
						: ''}"
				>
					{#if entry.icon}
						<SetIcon name={entry.icon} class="size-4" />
					{:else}
						<span class="size-4" aria-hidden="true"></span>
					{/if}
					<span class="flex-1">{entry.label}</span>
					{#if entry.key}
						<kbd class="text-xs font-normal text-muted-foreground">{entry.key}</kbd>
					{/if}
				</button>
			{/if}
		{/each}
	</div>
{/if}
