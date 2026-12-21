<script lang="ts">
	// Your avatar. At the top, the one you are using now. Then your saved pixel art avatars (use one,
	// change one, rename it, delete it, or draw a new one), and the classic picker with its parts.
	import { enhance } from '$app/forms';
	import {
		BODIES,
		COLOURS,
		FACES,
		HATS,
		cleanAvatar,
		randomAvatar,
		type AvatarConfig
	} from '#lib/avatar.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	let current = $derived(data.profile.avatar);

	// The classic avatar being picked. It starts as the saved parts, and the preview changes as the
	// person chooses. Nothing is saved until they press the button.
	// svelte-ignore state_referenced_locally
	let draft: AvatarConfig = $state({ ...data.profile.avatar, pixelId: undefined });

	function choose(part: 'body' | 'colour' | 'hat' | 'face', id: string) {
		draft = cleanAvatar({ ...draft, [part]: id });
	}

	const groups = [
		{ key: 'body', title: 'Character', options: BODIES },
		{ key: 'colour', title: 'Colour', options: COLOURS },
		{ key: 'hat', title: 'Hat', options: HATS },
		{ key: 'face', title: 'Face', options: FACES }
	] as const;

	const buttonClass =
		'rounded bg-primary px-4 py-2 font-semibold text-primary-foreground hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted-foreground/50 px-4 py-2 font-semibold hover:border-primary';
	const inputClass = 'rounded border border-muted-foreground/50 bg-background px-3 py-2';
</script>

<svelte:head>
	<title>Your avatar | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-10">
	<header class="flex items-center gap-5">
		<Avatar avatar={current} class="size-28" />
		<div>
			<h1 class="text-3xl font-bold">Your avatar</h1>
			<p class="text-muted-foreground">
				{current.pixelId ? 'You are using a pixel art avatar.' : 'You are using a classic avatar.'}
				Other members see it next to your nickname.
			</p>
		</div>
	</header>

	{#if form?.avatarError}
		<p role="alert" class="font-semibold text-destructive">{form.avatarError}</p>
	{/if}

	<section class="space-y-4" aria-labelledby="pixel-title">
		<h2 id="pixel-title" class="text-2xl font-bold">
			Pixel art avatars
			<span class="text-base font-normal text-muted-foreground">
				{data.avatars.length} of {data.max}
			</span>
		</h2>
		<p class="text-sm text-muted-foreground">
			Draw your own in the pixel art tool, then press <strong>Save as avatar</strong>. A saved
			avatar can't be changed: to change one, open a copy, draw, and save it as a new one.
		</p>

		<form method="POST" action="?/create" class="flex flex-wrap items-center gap-3">
			<label for="size" class="font-semibold">New pixel avatar, size</label>
			<select id="size" name="size" class={inputClass}>
				{#each data.sizes as size (size)}
					<option value={size} selected={size === 64}>{size} × {size}</option>
				{/each}
			</select>
			<button type="submit" class={buttonClass}>Draw a new one</button>
		</form>

		{#if data.avatars.length === 0}
			<p>You have no pixel art avatars yet.</p>
		{:else}
			<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.avatars as item (item.id)}
					{@const using = current.pixelId === item.id}
					<li
						class="space-y-3 rounded border p-4 {using
							? 'border-primary'
							: 'border-muted-foreground/30'}"
					>
						<div class="flex items-center gap-3">
							<Avatar avatar={{ ...current, pixelId: item.id }} class="size-20" />
							<div class="min-w-0">
								<p class="truncate font-bold">{item.title}</p>
								<p class="text-sm text-muted-foreground">
									{item.size} × {item.size}{item.frames > 1 ? ` · ${item.frames} frames` : ''}
								</p>
								{#if using}
									<p class="text-sm font-semibold text-primary">In use</p>
								{/if}
							</div>
						</div>
						<div class="flex flex-wrap gap-2">
							{#if !using}
								<form method="POST" action="?/use" use:enhance>
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class={buttonClass}>Use</button>
								</form>
							{/if}
							<form method="POST" action="?/edit">
								<input type="hidden" name="id" value={item.id} />
								<button type="submit" class={quietButtonClass}>Open a copy</button>
							</form>
							<form
								method="POST"
								action="?/remove"
								use:enhance
								onsubmit={(event) => {
									if (!confirm(`Delete the avatar "${item.title}"?`)) event.preventDefault();
								}}
							>
								<input type="hidden" name="id" value={item.id} />
								<button type="submit" class={quietButtonClass}>Delete</button>
							</form>
						</div>
						<details>
							<summary class="cursor-pointer text-sm font-semibold">Rename</summary>
							<form method="POST" action="?/rename" use:enhance class="mt-2 flex gap-2">
								<input type="hidden" name="id" value={item.id} />
								<input
									name="title"
									value={item.title}
									maxlength="60"
									aria-label="Name"
									class="min-w-0 flex-1 {inputClass}"
								/>
								<button type="submit" class={quietButtonClass}>Save</button>
							</form>
						</details>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="space-y-4" aria-labelledby="classic-title">
		<h2 id="classic-title" class="text-2xl font-bold">Classic avatar</h2>
		<form method="POST" action="?/classic" use:enhance class="space-y-4">
			<Avatar avatar={draft} class="size-32" />

			{#each groups as group (group.key)}
				<fieldset class="space-y-1">
					<legend class="font-semibold">{group.title}</legend>
					<div class="flex flex-wrap gap-2">
						{#each group.options as option (option.id)}
							<label
								class="cursor-pointer rounded border border-muted-foreground/50 px-3 py-1 text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2"
							>
								<input
									type="radio"
									name={group.key}
									value={option.id}
									checked={draft[group.key] === option.id}
									onchange={() => choose(group.key, option.id)}
									class="sr-only"
								/>
								{option.label}
							</label>
						{/each}
					</div>
				</fieldset>
			{/each}

			{#if form?.classicSaved}
				<p role="status" class="text-sm font-semibold">Now using this classic avatar.</p>
			{/if}
			<div class="flex gap-3">
				<button type="submit" class={buttonClass}>Use this classic avatar</button>
				<button type="button" onclick={() => (draft = randomAvatar())} class={quietButtonClass}>
					Randomise
				</button>
			</div>
		</form>
	</section>
</Page>
