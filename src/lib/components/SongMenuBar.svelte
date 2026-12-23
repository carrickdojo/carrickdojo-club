<script lang="ts">
	// The menu bar of Song Maker: File, Edit, Track, Play, View and Help, like the music programs
	// people use later (GarageBand, Ableton Live, Reaper, LMMS, Audacity). It is made from the list of
	// commands, so it shows the same things as the search box and the shortcut list.
	import SetIcon from '#lib/components/SetIcon.svelte';
	import * as Menubar from '#lib/components/ui/menubar/index.ts';
	import { Kbd } from '#lib/components/ui/kbd/index.ts';
	import { SONG_MENUS, type SongCommand } from '#lib/song-commands.ts';

	let {
		commands,
		onsearch
	}: {
		commands: SongCommand[];
		// Opens the search box (Ctrl+K)
		onsearch: () => void;
	} = $props();
</script>

<div
	class="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-muted-foreground/25 bg-card px-1.5 py-1"
	data-tour="menubar"
>
	<Menubar.Root aria-label="Song Maker menus">
		{#each SONG_MENUS as menu (menu.id)}
			<Menubar.Menu>
				<Menubar.Trigger>
					<SetIcon name={menu.icon} class="mr-1.5 size-4 text-primary" />
					{menu.id}
				</Menubar.Trigger>
				<Menubar.Content>
					{#each commands.filter((one) => one.menu === menu.id) as one (one.id)}
						{#if one.divider}<Menubar.Separator />{/if}
						{#if one.checked !== undefined}
							<Menubar.CheckboxItem
								checked={one.checked}
								disabled={one.off}
								onCheckedChange={() => one.run()}
							>
								<span class="grid size-4 place-items-center text-primary">
									{#if one.checked}<SetIcon name="check" class="size-4" />{/if}
								</span>
								{one.label}
								{#if one.keys}<Menubar.Shortcut>{one.keys}</Menubar.Shortcut>{/if}
							</Menubar.CheckboxItem>
						{:else}
							<Menubar.Item disabled={one.off} onSelect={() => one.run()}>
								<span class="grid size-4 place-items-center text-primary">
									{#if one.icon}<SetIcon name={one.icon} class="size-4" />{/if}
								</span>
								{one.label}
								{#if one.keys}<Menubar.Shortcut>{one.keys}</Menubar.Shortcut>{/if}
							</Menubar.Item>
						{/if}
					{/each}
				</Menubar.Content>
			</Menubar.Menu>
		{/each}
	</Menubar.Root>
	<button
		type="button"
		onclick={onsearch}
		class="ml-auto flex h-8 items-center gap-2 rounded-lg border border-muted-foreground/30 px-3 text-sm text-muted-foreground outline-none hover:border-primary hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/50"
	>
		<SetIcon name="search" class="size-4" />
		<span class="max-sm:sr-only">Search for anything</span>
		<span class="flex gap-1 max-sm:hidden"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
	</button>
</div>
