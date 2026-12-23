<script lang="ts">
	// The right-click menu every tool uses. Wrap the part of the page that has the menu in it and give
	// it a list of items (see `menu.ts` for the standard order and the rules). The page area gets the
	// menu's `props` to spread on its own element, so the menu does not add a box to the layout:
	//
	//   <ContextMenu label="Bar tools" items={[...]}>
	//     {#snippet children(props)}<section {...props}>...</section>{/snippet}
	//   </ContextMenu>
	//
	// It opens with a right-click, with the Menu key or Shift and F10 on the keyboard, and with a long
	// press on a touch screen (the library, bits-ui, does all three). When it closes, focus goes back
	// to where it was, or to `restoreFocus` if the page gives one.
	import { ContextMenu as Menu } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import type { MenuEntry } from '#lib/menu.ts';

	let {
		label,
		items,
		children,
		restoreFocus
	}: {
		// What the menu is called for screen readers, e.g. "Bar tools"
		label: string;
		items: MenuEntry[];
		children: Snippet<[Record<string, unknown>]>;
		// Gives the element to focus when the menu closes (optional)
		restoreFocus?: () => HTMLElement | null | undefined;
	} = $props();
</script>

<Menu.Root>
	<Menu.Trigger>
		{#snippet child({ props })}
			{@render children(props)}
		{/snippet}
	</Menu.Trigger>
	<Menu.Portal>
		<Menu.Content
			aria-label={label}
			onCloseAutoFocus={(event) => {
				const target = restoreFocus?.();
				if (target) {
					event.preventDefault();
					target.focus();
				}
			}}
			class="z-50 max-h-[80vh] min-w-56 overflow-y-auto rounded-2xl border border-muted-foreground/30 bg-background p-1.5 text-sm text-foreground shadow-xl outline-none"
		>
			{#each items as entry, index (index)}
				{#if entry === 'separator'}
					<Menu.Separator class="-mx-1.5 my-1.5 h-px bg-muted-foreground/25" />
				{:else if 'heading' in entry}
					<div
						class="px-2.5 pt-1.5 pb-1 text-[11px] font-bold tracking-wide text-muted-foreground uppercase"
					>
						{entry.heading}
					</div>
				{:else}
					<Menu.Item
						disabled={entry.off}
						onSelect={entry.action}
						class="flex h-9 cursor-default items-center gap-2 rounded-lg px-2.5 font-semibold outline-none select-none data-highlighted:bg-muted data-disabled:opacity-40 {entry.danger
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
					</Menu.Item>
				{/if}
			{/each}
		</Menu.Content>
	</Menu.Portal>
</Menu.Root>
