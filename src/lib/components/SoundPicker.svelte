<script lang="ts">
	// The sound picker for the web page tool: a search box and a card for each sound in the club's
	// library, each with Play and Insert. It knows nothing about the editor, it only calls `oninsert`
	// with the sound. (The page tool puts the sound in the page.)
	import { resolve } from '$app/paths';
	import SoundCard from '#lib/components/SoundCard.svelte';
	import type { LibrarySound } from '#lib/sound-library.ts';

	let {
		sounds,
		oninsert,
		notice
	}: {
		sounds: LibrarySound[];
		oninsert: (sound: LibrarySound) => void;
		// A message to show, such as "Added"
		notice?: string;
	} = $props();

	let query = $state('');
	// Every word typed must be in the title, the description or a tag
	const shown = $derived.by(() => {
		const words = query.toLowerCase().split(/\s+/).filter(Boolean);
		return sounds.filter((item) => {
			const text = `${item.title} ${item.description} ${item.tags.join(' ')}`.toLowerCase();
			return words.every((word) => text.includes(word));
		});
	});
</script>

<label for="sound-picker-search" class="sr-only">Search sounds</label>
<input
	id="sound-picker-search"
	type="search"
	bind:value={query}
	placeholder="Search: laser, coin, boom…"
	class="mb-3 w-full rounded border border-muted-foreground/50 bg-background px-3 py-1.5"
/>

{#if notice}
	<p role="status" class="mb-3 rounded border-2 border-muted-foreground/50 p-2 text-sm">
		{notice}
	</p>
{/if}

{#if sounds.length === 0}
	<p class="text-sm">
		The sound library is empty so far. Make a sound effect and share it in the
		<a href={resolve('/(member)/sound-library')} class="underline">sound library</a>.
	</p>
{:else if shown.length === 0}
	<p class="text-sm">No sound matches that search.</p>
{:else}
	<ul class="space-y-3">
		{#each shown as item (item.id)}
			<li>
				<SoundCard {item}>
					{#snippet actions()}
						<button
							type="button"
							onclick={() => oninsert(item)}
							class="rounded border border-primary px-3 py-1 text-sm font-semibold hover:bg-primary/10"
						>
							Insert in my page
						</button>
					{/snippet}
				</SoundCard>
			</li>
		{/each}
	</ul>
	<p class="mt-3 text-sm text-muted-foreground">
		Your page gets a button that plays the sound from the club's library, and a comment saying who
		made it. Keep that comment if you share your page.
	</p>
{/if}
