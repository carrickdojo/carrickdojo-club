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
	import { ACHIEVEMENTS, CATEGORIES, findAchievement } from '#lib/achievements.ts';
	import { BELTS } from '#lib/belts.ts';
	import AchievementIcon from '#lib/components/AchievementIcon.svelte';
	import Belt from '#lib/components/Belt.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// What the boxes show: what the person just typed if the save failed, otherwise what is saved
	let nickname = $derived(form?.nickname ?? data.profile.nickname);
	let bio = $derived(form?.bio ?? data.profile.bio);

	// How each belt is drawn: earned ones in colour, the first one not yet earned as "next", and the
	// rest faded
	let nextBelt = $derived(BELTS.find((belt) => !data.belts.includes(belt.id))?.id);

	// The unlocked achievements, grouped by category in the order of the list. Each group is newest
	// first, because the server sends them that way. A secret one counts only once it is unlocked.
	let groupsOfAchievements = $derived(
		CATEGORIES.map((category) => ({
			label: category.label,
			items: data.achievements.flatMap((unlocked) => {
				const achievement = findAchievement(unlocked.id);
				return achievement?.category === category.id ? [achievement] : [];
			})
		})).filter((group) => group.items.length > 0)
	);
	let total = $derived(
		ACHIEVEMENTS.filter((a) => !a.secret || data.achievements.some((u) => u.id === a.id)).length
	);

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
		<a href={resolve('/account')} class="text-sm underline">Back to your account</a>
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

		<ul class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			{#each BELTS as belt (belt.id)}
				{@const earned = data.belts.includes(belt.id)}
				<li class="flex flex-col items-center gap-1 text-sm">
					<Belt
						hex={belt.hex}
						state={earned ? 'earned' : belt.id === nextBelt ? 'next' : 'locked'}
					/>
					<span class="font-semibold">{belt.label}</span>
					<span class="text-muted">{earned ? 'Earned' : belt.id === nextBelt ? 'Next' : ''}</span>
				</li>
			{/each}
		</ul>

		<h2 class="mt-10 mb-1 text-2xl font-bold">My achievements</h2>
		<p class="mb-4 text-sm text-muted">{data.achievements.length} of {total} unlocked</p>

		{#if groupsOfAchievements.length === 0}
			<p>None yet. Your mentors give these out when you do something great.</p>
		{:else}
			<div class="space-y-4">
				{#each groupsOfAchievements as group (group.label)}
					<div>
						<h3 class="mb-2 font-semibold">{group.label}</h3>
						<ul class="grid gap-2 sm:grid-cols-2">
							{#each group.items as achievement (achievement.id)}
								<li class="flex gap-3 rounded border border-muted/30 p-3">
									<AchievementIcon name={achievement.icon} class="size-8 shrink-0 text-accent" />
									<div>
										<p class="font-semibold">{achievement.title}</p>
										<p class="text-sm text-muted">{achievement.description}</p>
									</div>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		{/if}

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
