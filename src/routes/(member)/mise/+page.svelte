<script lang="ts">
	// Your own profile. A side panel with your avatar and nickname, and an "About me" form.
	// `data.profile` is what is saved. `form` holds a message after the form is sent.
	import { resolve } from '$app/paths';
	import { roleLabel } from '#lib/roles.ts';
	import AchievementList from '#lib/components/AchievementList.svelte';
	import BeltShelf from '#lib/components/BeltShelf.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	// What the boxes show: what the person just typed if the save failed, otherwise what is saved
	let nickname = $derived(form?.nickname ?? data.profile.nickname);
	let bio = $derived(form?.bio ?? data.profile.bio);
</script>

<svelte:head>
	<title>Your profile | CarrickDojo Club</title>
</svelte:head>

<Page class="grid gap-6 md:grid-cols-[14rem_1fr]">
	<aside class="space-y-3 text-center md:text-left">
		<Avatar avatar={data.profile.avatar} class="mx-auto size-28 md:mx-0" />
		<p class="text-2xl font-bold">{data.profile.nickname}</p>
		<p class="text-sm">
			<a href={resolve('/(member)/avatar')} class="underline">Change your avatar</a>
		</p>
		{#if data.roles.length > 0}
			<ul class="flex flex-wrap justify-center gap-2 md:justify-start">
				{#each data.roles as role (role)}
					<li class="rounded-full border border-primary px-3 py-0.5 text-sm font-semibold">
						{roleLabel(role)}
					</li>
				{/each}
			</ul>
		{/if}
		<a href={resolve('/(member)/account')} class="text-sm underline">Account settings</a>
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
					class="w-full rounded border border-muted-foreground/50 bg-background px-3 py-2"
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
					class="w-full rounded border border-muted-foreground/50 bg-background px-3 py-2"
				></textarea>
				<p class="text-sm text-muted-foreground">
					Up to 160 characters. No links, emails or phone numbers.
				</p>
			</div>
			{#if form?.error}
				<p role="alert" class="text-sm font-semibold text-primary">{form.error}</p>
			{:else if form?.saved}
				<p role="status" class="text-sm font-semibold">Saved.</p>
			{/if}
			<button
				type="submit"
				class="rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90"
			>
				Save
			</button>
		</form>

		<h2 class="mt-10 mb-4 text-2xl font-bold">My belts</h2>
		<BeltShelf belts={data.belts} />
		<p class="mt-3 text-sm">
			<a href={resolve('/(member)/mise/belts')} class="underline">All about belts</a>
		</p>

		<h2 class="mt-10 mb-1 text-2xl font-bold">My achievements</h2>
		<AchievementList unlocked={data.achievements} />
		<p class="mt-3 text-sm">
			<a href={resolve('/(member)/mise/achievements')} class="underline">
				All about achievements
			</a>
		</p>
	</section>
</Page>
