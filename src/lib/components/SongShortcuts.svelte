<script lang="ts">
	// The list of keyboard shortcuts (press ? to open it), made from the same list as the menu bar.
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Kbd } from '#lib/components/ui/kbd/index.ts';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import { SONG_MENUS, type SongCommand } from '#lib/song-commands.ts';

	let { open = $bindable(false), commands }: { open?: boolean; commands: SongCommand[] } = $props();

	// Things that are done with the mouse, which the menus do not list
	const MOUSE: { what: string; how: string }[] = [
		{ what: 'Open a block in the editor', how: 'Double-click it' },
		{ what: 'Move a block', how: 'Drag its top strip' },
		{ what: 'Copy a block', how: 'Hold Alt and drag it' },
		{ what: 'Pick several bars', how: 'Shift and click' },
		{ what: 'Loop some bars', how: 'Drag over their numbers' },
		{ what: 'The menu for anything', how: 'Right-click it' }
	];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-w-2xl">
		<Dialog.Title class="flex items-center gap-2 text-lg font-bold">
			<SetIcon name="keyboard" class="size-5 text-primary" />
			Keyboard shortcuts
		</Dialog.Title>
		<Dialog.Description class="text-sm text-muted-foreground">
			They work when you are not typing in a box. The same keys are used in most music programs.
		</Dialog.Description>
		<div class="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
			{#each SONG_MENUS as menu (menu.id)}
				{@const items = commands.filter((one) => one.menu === menu.id && one.keys)}
				{#if items.length > 0}
					<section>
						<h3
							class="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase"
						>
							<SetIcon name={menu.icon} class="size-3.5 text-primary" />
							{menu.id}
						</h3>
						<ul class="space-y-1">
							{#each items as one (one.id)}
								<li class="flex items-center justify-between gap-2 text-sm">
									{one.label}
									<span class="flex shrink-0 gap-1">
										{#each (one.keys ?? '').split('+') as part (part)}<Kbd>{part}</Kbd>{/each}
									</span>
								</li>
							{/each}
						</ul>
					</section>
				{/if}
			{/each}
			<section>
				<h3
					class="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase"
				>
					<SetIcon name="box-select" class="size-3.5 text-primary" />
					With the mouse
				</h3>
				<ul class="space-y-1">
					{#each MOUSE as one (one.what)}
						<li class="flex items-center justify-between gap-2 text-sm">
							{one.what}
							<span class="shrink-0 text-xs text-muted-foreground">{one.how}</span>
						</li>
					{/each}
				</ul>
			</section>
		</div>
		<div class="mt-4 flex justify-end">
			<Dialog.Close
				class="h-9 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
			>
				Close
			</Dialog.Close>
		</div>
	</Dialog.Content>
</Dialog.Root>
