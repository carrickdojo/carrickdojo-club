<script lang="ts">
	// The search box of Song Maker (Ctrl+K): type a few letters of what you want to do, then press Enter.
	// It is made from the same list of commands as the menu bar, with the bits-ui Command parts.
	import { Command } from 'bits-ui';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Kbd } from '#lib/components/ui/kbd/index.ts';
	import { SONG_MENUS, type SongCommand } from '#lib/song-commands.ts';

	let { open = $bindable(false), commands }: { open?: boolean; commands: SongCommand[] } = $props();

	function choose(one: SongCommand): void {
		open = false;
		// Let the box close first, so what it opens (a menu, a question) is not closed again with it
		setTimeout(() => one.run(), 0);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="p-0">
		<Dialog.Title class="sr-only">Search for anything</Dialog.Title>
		<Dialog.Description class="sr-only">
			Type to find something to do in Song Maker, then press Enter.
		</Dialog.Description>
		<Command.Root class="flex flex-col">
			<div class="flex items-center gap-2 border-b border-muted-foreground/25 px-3">
				<SetIcon name="search" class="size-4 text-muted-foreground" />
				<Command.Input
					placeholder="What do you want to do? (try: tempo, import, mute)"
					class="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
				/>
			</div>
			<Command.List class="max-h-80 overflow-y-auto p-1.5">
				<Command.Viewport>
					<Command.Empty class="p-4 text-center text-sm text-muted-foreground">
						Nothing found. Try another word.
					</Command.Empty>
					{#each SONG_MENUS as menu (menu.id)}
						{@const items = commands.filter((one) => one.menu === menu.id)}
						{#if items.length > 0}
							<Command.Group>
								<Command.GroupHeading
									class="px-2.5 pt-2 pb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase"
								>
									{menu.id}
								</Command.GroupHeading>
								<Command.GroupItems>
									{#each items as one (one.id)}
										<Command.Item
											value="{menu.id} {one.label} {one.words ?? ''}"
											keywords={one.words ? one.words.split(' ') : []}
											disabled={one.off}
											onSelect={() => choose(one)}
											class="flex cursor-default items-center gap-2 rounded-lg px-2.5 py-2 text-sm outline-none select-none data-selected:bg-primary/15 data-disabled:opacity-40"
										>
											<span class="grid size-4 place-items-center text-primary">
												{#if one.checked}
													<SetIcon name="check" class="size-4" />
												{:else if one.icon}
													<SetIcon name={one.icon} class="size-4" />
												{/if}
											</span>
											{one.label}
											{#if one.keys}
												<span class="ml-auto flex gap-1">
													{#each one.keys.split('+') as part (part)}<Kbd>{part}</Kbd>{/each}
												</span>
											{/if}
										</Command.Item>
									{/each}
								</Command.GroupItems>
							</Command.Group>
						{/if}
					{/each}
				</Command.Viewport>
			</Command.List>
		</Command.Root>
	</Dialog.Content>
</Dialog.Root>
