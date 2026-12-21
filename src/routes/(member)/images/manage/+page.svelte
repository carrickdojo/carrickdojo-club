<script lang="ts">
	// Managing the picture library: add a picture (choose a file, drag it in, or paste it from the
	// clipboard), edit the words about a picture, remove one, and manage the groups. Members see the
	// result on the Images page and in the web page tool's Pictures tab.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { thumbUrl } from '#lib/images.ts';
	import { shrinkImage } from '#lib/shrink-image.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	const kb = (bytes: number): string => `${Math.max(1, Math.round(bytes / 1024))} KB`;
	const mb = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

	let sending = $state(false);
	let fileInput = $state<HTMLInputElement>();
	let chosen = $state<{ url: string; note: string } | undefined>();
	let dragging = $state(false);

	// Takes a picture file (chosen, dropped or pasted): makes a big one smaller, puts it in the file
	// box so the form sends it, and shows a preview
	async function takeFile(file: File): Promise<void> {
		const small = await shrinkImage(file);
		const transfer = new DataTransfer();
		transfer.items.add(small);
		if (fileInput) fileInput.files = transfer.files;
		if (chosen) URL.revokeObjectURL(chosen.url);
		chosen = { url: URL.createObjectURL(small), note: `${small.name}, ${kb(small.size)}` };
	}

	// Ctrl+V anywhere on the page uses a copied picture. Pasting text into a box still works as usual.
	function paste(event: ClipboardEvent): void {
		const file = [...(event.clipboardData?.files ?? [])].find((item) =>
			item.type.startsWith('image/')
		);
		if (!file) return;
		event.preventDefault();
		void takeFile(file);
	}

	function drop(event: DragEvent): void {
		event.preventDefault();
		dragging = false;
		const file = event.dataTransfer?.files[0];
		if (file) void takeFile(file);
	}

	const inputClass = 'w-full rounded border border-muted-foreground/50 bg-background px-3 py-1.5';
	const labelClass = 'block font-semibold';
	const buttonClass =
		'rounded bg-primary px-4 py-1.5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50';
	const quietClass =
		'rounded border border-muted-foreground/50 px-3 py-1 font-semibold hover:border-primary';
</script>

<svelte:head>
	<title>Pictures | CarrickDojo Club</title>
</svelte:head>

<svelte:window onpaste={paste} />

<Page class="space-y-8">
	<div>
		<h1 class="text-3xl font-bold">Manage pictures</h1>
		<p>
			The picture library for every project. Members find pictures on the
			<a href={resolve('/(member)/images')} class="font-semibold text-primary underline">Images</a>
			page and in the web page tool. Members never upload pictures, and the pictures are drawings and
			logos, never photos of people.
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
	{:else if form?.removed || form?.groupAdded || form?.groupSaved || form?.groupRemoved}
		<p role="status" class="rounded border border-muted-foreground/40 p-3 font-semibold">Done.</p>
	{/if}

	{#if !data.ready}
		<p role="alert" class="rounded border border-primary p-3 font-semibold">
			Uploads are not set up yet: the four R2 settings are missing. Ask a technical mentor.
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
					if (result.type === 'success' && chosen) {
						URL.revokeObjectURL(chosen.url);
						chosen = undefined;
					}
					sending = false;
				};
			}}
		>
			<h2 class="text-xl font-bold">Add a picture</h2>
			<div
				role="group"
				aria-label="Picture file"
				class="rounded border-2 border-dashed p-4 text-center {dragging
					? 'border-primary bg-primary/10'
					: 'border-muted-foreground/50'}"
				ondragover={(event) => {
					event.preventDefault();
					dragging = true;
				}}
				ondragleave={() => (dragging = false)}
				ondrop={drop}
			>
				{#if chosen}
					<img src={chosen.url} alt="Preview of your file" class="mx-auto mb-2 max-h-40" />
					<p class="text-sm text-muted-foreground">{chosen.note}</p>
				{:else}
					<p class="font-semibold">Drop a picture here, or press Ctrl+V to paste a copied one</p>
				{/if}
				<label for="file" class="mt-2 block text-sm">
					Or choose a file (.svg, .png, .jpg or .webp, up to {mb(data.maxUploadBytes)}). It is made
					smaller automatically and the original is not kept.
				</label>
				<input
					id="file"
					name="file"
					type="file"
					accept=".svg,.webp,.png,.jpg,.jpeg"
					required
					bind:this={fileInput}
					onchange={(event) => {
						const file = event.currentTarget.files?.[0];
						if (file) void takeFile(file);
					}}
					class="mx-auto mt-1 block"
				/>
			</div>
			<div class="grid gap-3 sm:grid-cols-2">
				<div>
					<label for="title" class={labelClass}>Title</label>
					<input id="title" name="title" maxlength="40" required class={inputClass} />
				</div>
				<div>
					<label for="category" class={labelClass}>Group</label>
					<select id="category" name="category" class={inputClass}>
						{#each data.categories as item (item.id)}
							<option value={item.id}>{item.label}</option>
						{/each}
					</select>
				</div>
			</div>
			<div>
				<label for="alt" class={labelClass}>Alt text: what the picture shows</label>
				<input
					id="alt"
					name="alt"
					maxlength="125"
					required
					placeholder="A friendly purple robot"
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
					placeholder="robot, machine, purple"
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
				<input type="checkbox" name="drawing" value="yes" required class="mt-1" />
				<span>This is a drawing or a logo. It is not a photo of a person.</span>
			</label>
			<button type="submit" class={buttonClass} disabled={sending}>
				{sending ? 'Adding…' : 'Add picture'}
			</button>
		</form>
	{/if}

	<section class="space-y-3">
		<h2 class="text-xl font-bold">Groups</h2>
		<ul class="space-y-2">
			{#each data.categories as item (item.id)}
				<li class="flex flex-wrap items-center gap-2">
					<form method="POST" action="?/renameCategory" use:enhance class="flex items-center gap-2">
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
					<span class="text-sm text-muted-foreground">{item.count} pictures</span>
					{#if item.count === 0}
						<form method="POST" action="?/deleteCategory" use:enhance>
							<input type="hidden" name="id" value={item.id} />
							<button type="submit" class={quietClass}>Delete</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
		<form method="POST" action="?/addCategory" use:enhance class="flex items-center gap-2">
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
		<h2 class="text-xl font-bold">Pictures added here</h2>
		<p class="text-sm text-muted-foreground">
			{mb(data.usedBytes)} used of {mb(data.maxBytes)}. The pictures built into the site are in
			<code>images.json</code> and change in the code. Removing a picture breaks it on any page that uses
			it.
		</p>
		{#if data.images.length === 0}
			<p>No pictures have been added here yet.</p>
		{:else}
			<ul class="space-y-2">
				{#each data.images as item (item.id)}
					<li class="rounded border border-muted-foreground/30 p-3">
						<details>
							<summary class="flex cursor-pointer items-center gap-3">
								<img
									src={thumbUrl(item)}
									alt={item.alt}
									width={item.thumbWidth ?? item.width}
									height={item.thumbHeight ?? item.height}
									loading="lazy"
									class="size-14 rounded bg-white object-contain p-1"
								/>
								<span class="min-w-0 flex-1">
									<span class="block font-bold">{item.title}</span>
									<span class="block truncate text-sm text-muted-foreground">
										{kb(item.bytes)} · {item.tags.join(', ')} · added by {item.addedByName ??
											'someone'}
									</span>
								</span>
							</summary>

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
											{#each data.categories as group (group.id)}
												<option value={group.id} selected={group.id === item.category}>
													{group.label}
												</option>
											{/each}
										</select>
									</label>
								</div>
								<label class="block">
									<span class={labelClass}>Alt text</span>
									<input name="alt" value={item.alt} maxlength="125" required class={inputClass} />
								</label>
								<label class="block">
									<span class={labelClass}>Tags</span>
									<input name="tags" value={item.tags.join(', ')} required class={inputClass} />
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
								</div>
								<button type="submit" class={buttonClass}>Save changes</button>
							</form>
							<form
								method="POST"
								action="?/remove"
								use:enhance
								class="mt-2"
								onsubmit={(event) => {
									if (!confirm(`Remove “${item.title}”? Pages that use it will show it broken.`))
										event.preventDefault();
								}}
							>
								<input type="hidden" name="id" value={item.id} />
								<button type="submit" class={quietClass}>Remove this picture</button>
							</form>
						</details>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</Page>
