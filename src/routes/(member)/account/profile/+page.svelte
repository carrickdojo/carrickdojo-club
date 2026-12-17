<script lang="ts">
	// Your own profile. A side panel with your avatar and nickname, and an "About me" form.
	// `data.profile` is what is saved. `form` holds a message after the form is sent.
	import { resolve } from '$app/paths';
	import {
		BODIES,
		COLOURS,
		FACES,
		HATS,
		cleanAvatar,
		randomAvatar,
		type AvatarConfig
	} from '#lib/avatar.ts';
	import { roleLabel } from '#lib/roles.ts';
	import AchievementList from '#lib/components/AchievementList.svelte';
	import BeltShelf from '#lib/components/BeltShelf.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// What the boxes show: what the person just typed if the save failed, otherwise what is saved
	let nickname = $derived(form?.nickname ?? data.profile.nickname);
	let bio = $derived(form?.bio ?? data.profile.bio);

	// The avatar being picked. It starts as the saved one, and the preview changes as the person
	// chooses. Nothing is saved until they press the save button.
	// (We only want the starting value, so the warning about `data` is not needed.)
	// svelte-ignore state_referenced_locally
	let draft: AvatarConfig = $state({ ...data.profile.avatar });

	// Called when a choice is clicked: changes that one part and keeps the rest
	function choose(part: keyof AvatarConfig, id: string) {
		draft = cleanAvatar({ ...draft, [part]: id });
	}

	// The four lists the picker shows, one group of choices for each part of the avatar
	const groups = [
		{ key: 'body', title: 'Character', options: BODIES },
		{ key: 'colour', title: 'Colour', options: COLOURS },
		{ key: 'hat', title: 'Hat', options: HATS },
		{ key: 'face', title: 'Face', options: FACES }
	] as const;
</script>

<svelte:head>
	<title>Your profile | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto grid w-full max-w-3xl gap-6 p-6 md:grid-cols-[14rem_1fr]">
	<aside class="space-y-3 text-center md:text-left">
		<Avatar avatar={data.profile.avatar} class="mx-auto size-28 md:mx-0" />
		<p class="text-2xl font-bold">{data.profile.nickname}</p>
		{#if data.roles.length > 0}
			<ul class="flex flex-wrap justify-center gap-2 md:justify-start">
				{#each data.roles as role (role)}
					<li class="rounded-full border border-accent px-3 py-0.5 text-sm font-semibold">
						{roleLabel(role)}
					</li>
				{/each}
			</ul>
		{/if}
		<a href={resolve('/(member)/account')} class="text-sm underline">Back to your account</a>
	</aside>

	<section>
		<h1 class="mb-4 text-3xl font-bold">About me</h1>

		<form method="POST" action="?/save" class="space-y-4">
			<div class="space-y-1">
				<label for="nickname" class="block font-semibold">Nickname</label>
				<input
					id="nickname"
					name="nickname"
					required
					maxlength="20"
					value={nickname}
					class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
				/>
			</div>
			<div class="space-y-1">
				<label for="bio" class="block font-semibold">Bio</label>
				<textarea
					id="bio"
					name="bio"
					rows="3"
					maxlength="160"
					value={bio}
					class="w-full rounded border border-muted/50 bg-bg px-3 py-2"></textarea>
				<p class="text-sm text-muted">Up to 160 characters. No links, emails or phone numbers.</p>
			</div>
			{#if form?.error}
				<p role="alert" class="text-sm font-semibold text-accent">{form.error}</p>
			{:else if form?.saved}
				<p role="status" class="text-sm font-semibold">Saved.</p>
			{/if}
			<button
				type="submit"
				class="rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90"
			>
				Save
			</button>
		</form>

		<h2 class="mt-10 mb-4 text-2xl font-bold">My belts</h2>
		<BeltShelf belts={data.belts} />
		<p class="mt-3 text-sm">
			<a href={resolve('/(member)/account/belts')} class="underline">All about belts</a>
		</p>

		<h2 class="mt-10 mb-1 text-2xl font-bold">My achievements</h2>
		<AchievementList unlocked={data.achievements} />
		<p class="mt-3 text-sm">
			<a href={resolve('/(member)/account/achievements')} class="underline">
				All about achievements
			</a>
		</p>

		<h2 class="mt-10 mb-4 text-2xl font-bold">My avatar</h2>

		<form method="POST" action="?/avatar" class="space-y-4">
			<Avatar avatar={draft} class="size-32 transition-transform motion-reduce:transition-none" />

			{#each groups as group (group.key)}
				<fieldset class="space-y-1">
					<legend class="font-semibold">{group.title}</legend>
					<div class="flex flex-wrap gap-2">
						{#each group.options as option (option.id)}
							<label
								class="cursor-pointer rounded border border-muted/50 px-3 py-1 text-sm has-checked:border-accent has-checked:bg-accent has-checked:text-bg has-focus-visible:outline-2"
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

			{#if form?.avatarSaved}
				<p role="status" class="text-sm font-semibold">Avatar saved.</p>
			{/if}
			<div class="flex gap-3">
				<button
					type="submit"
					class="rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90"
				>
					Save avatar
				</button>
				<button
					type="button"
					onclick={() => (draft = randomAvatar())}
					class="rounded border border-muted/50 px-5 py-2 font-semibold hover:border-accent"
				>
					Randomise
				</button>
			</div>
		</form>
	</section>
</div>
