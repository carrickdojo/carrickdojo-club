<script lang="ts">
	// Managing the sound library: add a sound (a WAV file), edit the words about a sound, remove one,
	// look at reported sounds, and manage the groups. Members see the result on the Sound library page
	// and in the web page tool's Sounds tab. Members' own sounds come in through the review queue.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Page from '#lib/components/Page.svelte';
	import SoundCard from '#lib/components/SoundCard.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const kb = (bytes: number): string => `${Math.max(1, Math.round(bytes / 1024))} KB`;
	const mb = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

	let sending = $state(false);
	// A chosen file can be listened to before it is added
	let preview = $state<string | undefined>();

	function choose(file: File | undefined): void {
		if (preview) URL.revokeObjectURL(preview);
		preview = file ? URL.createObjectURL(file) : undefined;
	}

	const inputClass = 'w-full rounded border border-muted-foreground/50 bg-background px-3 py-1.5';
	const labelClass = 'block font-semibold';
	const buttonClass =
		'rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50';
	const quietClass =
		'rounded border border-muted-foreground/50 px-3 py-1 font-semibold hover:border-primary';
</script>

<svelte:head>
	<title>Manage sounds | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-8">
	<div>
		<h1 class="text-3xl font-bold">🔊 Manage sounds</h1>
		<p class="max-w-prose">
			The sound library for every project. Members find sounds on the
			<a href={resolve('/(member)/sound-library')} class="font-semibold text-primary underline">
				Sound library
			</a>
			page and in the web page tool. Members never upload files: they make a sound with the sound effect
			maker and a reviewer approves it. Sounds you add here are effects and music, never a recording of
			a person.
		</p>
	</div>

	{#if form?.error}
		<p role="alert" class="rounded border border-primary p-3 font-semibold text-primary">
			{form.error}
		</p>
	{:else if form?.added}
		<p role="status" class="rounded border border-muted-foreground/40 p-3 font-semibold">
			Added “{form.added}”.
		</p>
	{:else if form?.saved}
		<p role="status" class="rounded border border-muted-foreground/40 p-3 font-semibold">
			Saved “{form.saved}”.
		</p>
	{:else if form?.removed || form?.cleared || form?.groupAdded || form?.groupSaved || form?.groupRemoved}
		<p role="status" class="rounded border border-muted-foreground/40 p-3 font-semibold">Done.</p>
	{/if}

	{#if !data.ready}
		<p role="alert" class="rounded border border-primary p-3 font-semibold">
			Sounds are not set up yet: the R2 settings are missing (including <code>
				R2_SOUNDS_BUCKET
			</code>). Ask a technical mentor.
		</p>
	{:else}
		<form
			method="POST"
			action="?/add"
			enctype="multipart/form-data"
			class="space-y-3 rounded border border-muted-foreground/30 p-4"
			use:enhance={() => {
				sending = true;
				return async ({ result, update }) => {
					await update();
					if (result.type === 'success') choose(undefined);
					sending = false;
				};
			}}
		>
			<h2 class="text-xl font-bold">Add a sound</h2>
			<div>
				<label for="file" class={labelClass}>
					WAV file (plain 16-bit sound, up to {data.maxSeconds} seconds and {mb(
						data.maxUploadBytes
					)})
				</label>
				<input
					id="file"
					name="file"
					type="file"
					accept=".wav,audio/wav"
					required
					onchange={(event) => choose(event.currentTarget.files?.[0])}
					class="mt-1 block"
				/>
				{#if preview}
					<audio controls src={preview} class="mt-2 w-full max-w-md"></audio>
				{/if}
			</div>
			<div class="grid gap-3 sm:grid-cols-2">
				<div>
					<label for="title" class={labelClass}>Title</label>
					<input id="title" name="title" maxlength="40" required class={inputClass} />
				</div>
				<div>
					<label for="category" class={labelClass}>Group</label>
					<select id="category" name="category" class={inputClass}>
						{#each data.groups as item (item.id)}
							<option value={item.id}>{item.label}</option>
						{/each}
					</select>
				</div>
			</div>
			<div>
				<label for="description" class={labelClass}>
					What it sounds like (for people who cannot hear it)
				</label>
				<input
					id="description"
					name="description"
					maxlength="125"
					required
					placeholder="A short rising laser zap"
					class={inputClass}
				/>
			</div>
			<div>
				<label for="tags" class={labelClass}>Tags (words to find it by, with commas)</label>
				<input
					id="tags"
					name="tags"
					list="known-tags"
					required
					placeholder="laser, zap, game"
					class={inputClass}
				/>
				<datalist id="known-tags">
					{#each data.tags as item (item.tag)}
						<option value={item.tag}></option>
					{/each}
				</datalist>
			</div>
			<div class="grid gap-3 sm:grid-cols-2">
				<div>
					<label for="licence" class={labelClass}>Licence</label>
					<input
						id="licence"
						name="licence"
						maxlength="80"
						required
						value="CC0 (free to use for anything)"
						class={inputClass}
					/>
				</div>
				<div>
					<label for="credit" class={labelClass}>Credit: who made it</label>
					<input id="credit" name="credit" maxlength="80" required class={inputClass} />
				</div>
			</div>
			<label class="flex items-start gap-2">
				<input type="checkbox" name="safe" value="yes" required class="mt-1" />
				<span>This is an effect or music. It is not a recording of a person.</span>
			</label>
			<button type="submit" class={buttonClass} disabled={sending}>
				{sending ? 'Adding…' : 'Add sound'}
			</button>
		</form>
	{/if}

	<section class="space-y-3">
		<h2 class="text-xl font-bold">Groups</h2>
		<ul class="space-y-2">
			{#each data.groups as item (item.id)}
				<li class="flex flex-wrap items-center gap-2">
					<form method="POST" action="?/renameGroup" use:enhance class="flex items-center gap-2">
						<input type="hidden" name="id" value={item.id} />
						<label class="sr-only" for="group-{item.id}">Name of group {item.label}</label>
						<input
							id="group-{item.id}"
							name="label"
							value={item.label}
							maxlength="24"
							required
							class="rounded border border-muted-foreground/50 bg-background px-3 py-1"
						/>
						<button type="submit" class={quietClass}>Rename</button>
					</form>
					<span class="text-sm text-muted-foreground">{item.count} sounds</span>
					{#if item.count === 0}
						<form method="POST" action="?/deleteGroup" use:enhance>
							<input type="hidden" name="id" value={item.id} />
							<button type="submit" class={quietClass}>Delete</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
		<form method="POST" action="?/addGroup" use:enhance class="flex items-center gap-2">
			<label for="new-group" class="font-semibold">New group</label>
			<input
				id="new-group"
				name="label"
				maxlength="24"
				required
				class="rounded border border-muted-foreground/50 bg-background px-3 py-1"
			/>
			<button type="submit" class={buttonClass}>Add group</button>
		</form>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-bold">Sounds in the library</h2>
		<p class="text-sm text-muted-foreground">
			{mb(data.usedBytes)} used of {mb(data.maxBytes)}. Reported sounds are listed first. The sounds
			built into the site are in <code>library-sounds.json</code> and change in the code. Removing a sound
			stops it playing on any page that uses it.
		</p>
		{#if data.sounds.length === 0}
			<p>No sounds have been added yet.</p>
		{:else}
			<ul class="grid gap-3 lg:grid-cols-2">
				{#each data.sounds as item (item.id)}
					<li>
						<SoundCard {item}>
							{#snippet actions()}
								<div class="w-full space-y-2">
									<p class="text-sm text-muted-foreground">
										{kb(item.bytes)} · {item.tags.join(', ')} · added by {item.addedByName ??
											'someone'}
									</p>
									{#if item.reported}
										<div class="flex flex-wrap items-center gap-2 rounded bg-destructive/10 p-2">
											<strong class="text-sm">A member reported this sound.</strong>
											<form method="POST" action="?/clearReport" use:enhance>
												<input type="hidden" name="id" value={item.id} />
												<button type="submit" class={quietClass}>It is fine</button>
											</form>
										</div>
									{/if}
									<details>
										<summary class="cursor-pointer font-semibold">Edit or remove</summary>
										<form method="POST" action="?/edit" use:enhance class="mt-3 space-y-2">
											<input type="hidden" name="id" value={item.id} />
											<div class="grid gap-2 sm:grid-cols-2">
												<label class="block">
													<span class={labelClass}>Title</span>
													<input
														name="title"
														value={item.title}
														maxlength="40"
														required
														class={inputClass}
													/>
												</label>
												<label class="block">
													<span class={labelClass}>Group</span>
													<select name="category" class={inputClass}>
														{#each data.groups as group (group.id)}
															<option value={group.id} selected={group.id === item.category}>
																{group.label}
															</option>
														{/each}
													</select>
												</label>
											</div>
											<label class="block">
												<span class={labelClass}>What it sounds like</span>
												<input
													name="description"
													value={item.description}
													maxlength="125"
													required
													class={inputClass}
												/>
											</label>
											<label class="block">
												<span class={labelClass}>Tags</span>
												<input
													name="tags"
													value={item.tags.join(', ')}
													required
													class={inputClass}
												/>
											</label>
											<div class="grid gap-2 sm:grid-cols-2">
												<label class="block">
													<span class={labelClass}>Licence</span>
													<input
														name="licence"
														value={item.licence}
														maxlength="80"
														required
														class={inputClass}
													/>
												</label>
												{#if item.memberCredit}
													<p class="text-sm">
														<span class={labelClass}>Credit</span>
														The member's own choice, shown as “{item.credit || 'no credit'}”.
													</p>
												{:else}
													<label class="block">
														<span class={labelClass}>Credit</span>
														<input
															name="credit"
															value={item.credit}
															maxlength="80"
															required
															class={inputClass}
														/>
													</label>
												{/if}
											</div>
											<button type="submit" class={buttonClass}>Save changes</button>
										</form>
										<form
											method="POST"
											action="?/remove"
											use:enhance
											class="mt-2"
											onsubmit={(event) => {
												if (
													!confirm(
														`Remove “${item.title}”? Pages that use it will stop playing it.`
													)
												)
													event.preventDefault();
											}}
										>
											<input type="hidden" name="id" value={item.id} />
											<button type="submit" class={quietClass}>Remove this sound</button>
										</form>
									</details>
								</div>
							{/snippet}
						</SoundCard>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</Page>
