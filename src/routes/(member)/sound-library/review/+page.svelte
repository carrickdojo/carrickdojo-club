<script lang="ts">
	// The review queue for sounds. Listen first, then choose: approve, send back (with a note), or turn
	// down (with a note). The note goes to the member, so it is kind and says what to change.
	import Page from '#lib/components/Page.svelte';
	import SoundCard from '#lib/components/SoundCard.svelte';
	import { NOTE_MAX } from '#lib/sound-library.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Review sounds | CarrickDojo Club</title>
</svelte:head>

<Page>
	<h1 class="mb-2 text-3xl font-bold">🔊 Review sounds</h1>
	<p class="mb-4 max-w-prose">
		Listen to each sound, with your own volume low. Approve it if it is fine for a club for young
		people: nothing rude, scary or very loud, and a sensible name. When you approve, choose its
		group and tags and say what it sounds like, and the site adds it to the library. If it needs a
		small change, send it back with a note. If it should not be shared, turn it down with a note
		saying why. The note goes to the member. You cannot review your own sounds.
	</p>

	{#if form?.decided}
		<p role="status" class="mb-3 rounded border-2 border-green-600 p-2 font-semibold">Saved.</p>
	{:else if form?.message}
		<p role="alert" class="mb-3 rounded border-2 border-destructive p-2">{form.message}</p>
	{/if}

	{#if data.queue.length === 0}
		<p class="rounded-xl bg-muted p-4">Nothing is waiting. Well done.</p>
	{:else}
		<ul class="grid gap-4 lg:grid-cols-2">
			{#each data.queue as item (item.id)}
				<li>
					<SoundCard {item}>
						{#snippet actions()}
							{#if item.mine}
								<p class="w-full text-sm">This is your own sound. Another reviewer must decide.</p>
							{:else}
								<form method="post" action="?/decide" class="w-full space-y-2">
									<input type="hidden" name="id" value={item.id} />
									<fieldset class="flex flex-wrap gap-3 text-sm">
										<legend class="sr-only">Your decision</legend>
										<label>
											<input type="radio" name="outcome" value="approved" required /> Approve
										</label>
										<label><input type="radio" name="outcome" value="changes" /> Send back</label>
										<label><input type="radio" name="outcome" value="rejected" /> Turn down</label>
									</fieldset>
									<fieldset class="space-y-2 rounded border border-muted-foreground/30 p-2 text-sm">
										<legend class="px-1 font-semibold">If you approve (needed to add it)</legend>
										<label class="block">
											Title
											<input
												name="title"
												value={item.title}
												maxlength="40"
												class="w-full rounded border border-muted-foreground/50 bg-background px-2 py-1"
											/>
										</label>
										<label class="block">
											Group
											<select
												name="category"
												class="w-full rounded border border-muted-foreground/50 bg-background px-2 py-1"
											>
												{#each data.groups as group (group.id)}
													<option value={group.id}>{group.label}</option>
												{/each}
											</select>
										</label>
										<label class="block">
											What it sounds like (for people who cannot hear it)
											<input
												name="description"
												maxlength="125"
												placeholder="A short rising laser zap"
												class="w-full rounded border border-muted-foreground/50 bg-background px-2 py-1"
											/>
										</label>
										<label class="block">
											Tags, with commas
											<input
												name="tags"
												placeholder="laser, zap, game"
												class="w-full rounded border border-muted-foreground/50 bg-background px-2 py-1"
											/>
										</label>
									</fieldset>
									<label class="block text-sm" for="note-{item.id}">
										Note for the member (needed to send back or turn down)
									</label>
									<textarea
										id="note-{item.id}"
										name="note"
										maxlength={NOTE_MAX}
										rows="2"
										class="w-full rounded border border-muted-foreground/50 bg-background px-2 py-1"
									></textarea>
									<button
										type="submit"
										class="rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90"
									>
										Save decision
									</button>
								</form>
							{/if}
						{/snippet}
					</SoundCard>
				</li>
			{/each}
		</ul>
	{/if}
</Page>
