<script lang="ts">
	// The account settings page: who is signed in, the privacy link, clearing what this browser has
	// saved, signing out, and (in red) deleting the account.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { SIDEBAR_COOKIE_NAME } from '#lib/components/ui/sidebar/constants.js';
	import { motion } from '#lib/motion.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { SOUND_ASPECTS } from '#lib/sound.ts';
	import { MOTION_ASPECTS, MOTION_CHOICES } from '#lib/motion.ts';
	import { clearTheme } from '#lib/theme.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// The day the account will be deleted, written for people (Irish style)
	let deletionDay = $derived(
		data.deletion
			? new Date(data.deletion).toLocaleDateString('en-IE', {
					day: 'numeric',
					month: 'long',
					year: 'numeric',
					timeZone: 'Europe/Dublin'
				})
			: undefined
	);

	// Forgets what this browser saved for the site: the day or night choice and whether the sidebar
	// is open. It does not sign you out.
	let cleared = $state(false);
	function clearSaved() {
		clearTheme();
		document.cookie = `${SIDEBAR_COOKIE_NAME}=; path=/; max-age=0`;
		cleared = true;
	}

	const buttonClass = 'rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted/50 px-5 py-2 font-semibold hover:border-accent';
	const h2Class = 'mb-2 text-xl font-bold';
</script>

<svelte:head>
	<title>Account settings | CarrickDojo Club</title>
</svelte:head>

<div class="mx-auto w-full max-w-xl space-y-8 p-6">
	<h1 class="text-3xl font-bold">Account settings</h1>

	<section>
		<h2 class={h2Class}>You</h2>
		<dl class="space-y-2">
			<div>
				<dt class="text-sm text-muted">Name</dt>
				<dd class="font-semibold">{data.user.name}</dd>
			</div>
			<div>
				<dt class="text-sm text-muted">Email</dt>
				<dd class="font-semibold">{data.user.email}</dd>
			</div>
		</dl>
	</section>

	<section>
		<h2 class={h2Class}>Privacy</h2>
		<p>
			Read what this site keeps about you, in
			<!-- The Privacy page links only once it is published (the layout works that out) -->
			{#if data.footer.privacy}
				<a href={resolve('/(public)/privacy')} class="underline">our privacy page</a>.
			{:else}
				<a
					href={resolve('/(public)/team/[...slug]', { slug: 'standards/privacy-for-kids' })}
					class="underline"
				>
					Privacy for kids
				</a>.
			{/if}
		</p>
	</section>

	<section>
		<h2 class={h2Class}>Motion</h2>
		<p class="mb-3 text-muted">
			Choose for each part of the site whether it moves. "Follow my browser" uses your browser's own
			"reduce motion" setting.
		</p>
		<form
			method="POST"
			action="?/motion"
			class="space-y-3"
			use:enhance={() =>
				async ({ result, update }) => {
					await update({ reset: false });
					// The page uses the new settings straight away, without a reload
					if (result.type === 'success' && result.data?.motion) motion.set(result.data.motion);
				}}
		>
			{#each MOTION_ASPECTS as aspect (aspect.id)}
				<div>
					<label for="motion-{aspect.id}" class="font-semibold">{aspect.label}</label>
					<span class="block text-sm text-muted">{aspect.help}</span>
					<select
						id="motion-{aspect.id}"
						name={aspect.id}
						class="mt-1 rounded border border-muted/50 bg-bg px-3 py-2"
					>
						{#each MOTION_CHOICES as choice (choice.id)}
							<option value={choice.id} selected={data.motion[aspect.id] === choice.id}>
								{choice.label}
							</option>
						{/each}
					</select>
				</div>
			{/each}
			<button class={buttonClass}>Save motion settings</button>
			{#if form?.motionSaved}
				<p role="status">Saved.</p>
			{/if}
		</form>
	</section>

	<section>
		<h2 class={h2Class}>Sound</h2>
		<p class="mb-3 text-muted">
			Choose how loud the site is, and which parts make sound. Your browser only plays sound after
			you have clicked or tapped the page.
		</p>
		<form
			method="POST"
			action="?/sound"
			class="space-y-3"
			use:enhance={() =>
				async ({ result, update }) => {
					await update({ reset: false });
					if (result.type === 'success' && result.data?.sound) sound.set(result.data.sound);
				}}
		>
			<div>
				<label for="sound-volume" class="font-semibold">Volume</label>
				<input
					id="sound-volume"
					type="range"
					name="volume"
					min="0"
					max="100"
					step="5"
					value={data.sound.volume}
					class="mt-1 block w-64 max-w-full"
				/>
			</div>
			{#each SOUND_ASPECTS as aspect (aspect.id)}
				<div>
					<label for="sound-{aspect.id}" class="font-semibold">{aspect.label}</label>
					<span class="block text-sm text-muted">{aspect.help}</span>
					<select
						id="sound-{aspect.id}"
						name={aspect.id}
						class="mt-1 rounded border border-muted/50 bg-bg px-3 py-2"
					>
						<option value="on" selected={data.sound[aspect.id] === 'on'}>On</option>
						<option value="off" selected={data.sound[aspect.id] === 'off'}>Off</option>
					</select>
				</div>
			{/each}
			<button class={buttonClass}>Save sound settings</button>
			{#if form?.soundSaved}
				<p role="status">Saved.</p>
			{/if}
		</form>
	</section>

	<section>
		<h2 class={h2Class}>This browser</h2>
		<p class="mb-3">
			The site remembers your day or night choice and whether the sidebar is open. This forgets
			both. You stay signed in.
		</p>
		<button type="button" onclick={clearSaved} class={quietButtonClass}>
			Clear saved settings
		</button>
		{#if cleared}
			<p role="status" class="mt-2 text-sm font-semibold">Cleared.</p>
		{/if}
	</section>

	<section>
		<h2 class={h2Class}>Password</h2>
		<form method="POST" action="?/changePassword" class="space-y-3">
			<div class="space-y-1">
				<label for="current" class="block font-semibold">Current password</label>
				<input
					id="current"
					name="current"
					type="password"
					required
					maxlength="128"
					autocomplete="current-password"
					class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
				/>
			</div>
			<div class="space-y-1">
				<label for="new-password" class="block font-semibold">New password</label>
				<input
					id="new-password"
					name="password"
					type="password"
					required
					minlength="8"
					maxlength="128"
					autocomplete="new-password"
					class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
				/>
			</div>
			<div class="space-y-1">
				<label for="again" class="block font-semibold">The new one again</label>
				<input
					id="again"
					name="again"
					type="password"
					required
					maxlength="128"
					autocomplete="new-password"
					class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
				/>
			</div>
			{#if form?.passwordError}
				<p role="alert" class="text-sm font-semibold text-red-600">{form.passwordError}</p>
			{/if}
			{#if form?.passwordChanged}
				<p role="status" class="text-sm font-semibold">
					Your password is changed. Other devices were signed out.
				</p>
			{/if}
			<button type="submit" class={quietButtonClass}>Change password</button>
		</form>
	</section>

	<section>
		<h2 class={h2Class}>Sign out</h2>
		<div class="flex flex-wrap gap-3">
			<form method="POST" action="?/signout">
				<button type="submit" class={buttonClass}>Sign out</button>
			</form>
			<form method="POST" action="?/signoutAll">
				<button type="submit" class={quietButtonClass}>Sign out everywhere</button>
			</form>
		</div>
		<p class="mt-2 text-sm text-muted">
			"Everywhere" ends every sign-in on every device, such as a phone or a computer you used once.
		</p>
	</section>

	<section class="rounded border-2 border-red-600 p-5">
		<h2 class="mb-2 text-xl font-bold text-red-600">Delete my account</h2>

		{#if deletionDay}
			<p class="mb-3 font-semibold">Your account will be deleted on {deletionDay}.</p>
			<p class="mb-3">Until then nothing is lost. If you change your mind, cancel now.</p>
			<form method="POST" action="?/cancelDelete">
				<button type="submit" class={buttonClass}>Keep my account</button>
			</form>
		{:else}
			<p class="mb-2">
				This deletes your account and everything on it: your profile, avatar, projects, belts,
				achievements and roles. Awards you gave to other members stay, without your name.
			</p>
			<p class="mb-4">
				You have {data.graceDays} days to change your mind. Until then you can still sign in and cancel.
				After that it cannot be undone.
			</p>
			<form method="POST" action="?/requestDelete" class="space-y-3">
				<div class="space-y-1">
					<label for="password" class="block font-semibold">Your password</label>
					<input
						id="password"
						name="password"
						type="password"
						autocomplete="current-password"
						required
						class="w-full rounded border border-muted/50 bg-bg px-3 py-2"
					/>
				</div>
				{#if form?.deleteError}
					<p role="alert" class="text-sm font-semibold text-red-600">{form.deleteError}</p>
				{/if}
				<button
					type="submit"
					class="rounded bg-red-700 px-5 py-2 font-semibold text-white hover:opacity-90"
				>
					Delete my account
				</button>
			</form>
		{/if}
	</section>
</div>
