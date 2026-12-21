<script lang="ts">
	// The account settings page: who is signed in, the privacy link, clearing what this browser has
	// saved, signing out, and (in red) deleting the account.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { SIDEBAR_COOKIE_NAME } from '#lib/components/ui/sidebar/constants.js';
	import { motion } from '#lib/motion.svelte.ts';
	import { recent } from '#lib/nav-recent.svelte.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { forgetCelebrations } from '#lib/stats-seen.ts';
	import { SOUND_ASPECTS } from '#lib/sound.ts';
	import { MOTION_ASPECTS, MOTION_CHOICES } from '#lib/motion.ts';
	import { clearTheme } from '#lib/theme.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';
	import ChoicePills from '#lib/components/ChoicePills.svelte';
	import SettingsCard from '#lib/components/SettingsCard.svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import KeyRoundIcon from '@lucide/svelte/icons/key-round';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import MonitorIcon from '@lucide/svelte/icons/monitor';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import UserIcon from '@lucide/svelte/icons/user';
	import Volume2Icon from '@lucide/svelte/icons/volume-2';
	import VolumeXIcon from '@lucide/svelte/icons/volume-x';
	import ZapIcon from '@lucide/svelte/icons/zap';
	import { COLOURS, type ColourId } from '#lib/nav.ts';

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

	// Forgets what this browser saved for the site: the day or night choice, whether the sidebar
	// is open, the recent pages and the My stats celebrations seen. It does not sign you out.
	let cleared = $state(false);
	function clearSaved() {
		clearTheme();
		recent.clear();
		forgetCelebrations();
		document.cookie = `${SIDEBAR_COOKIE_NAME}=; path=/; max-age=0`;
		cleared = true;
	}

	// The volume slider's own value, so the number beside it moves as you drag
	let dragged = $state<number>();
	const volume = $derived(dragged ?? data.sound.volume);

	// Buttons are round and in the colour of their card; the quiet one has just an outline
	const buttonFor = (colour: ColourId) =>
		`rounded-full px-5 py-2 font-semibold transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none motion-reduce:hover:scale-100 ${COLOURS[colour].dot}`;
	const quietButtonClass =
		'rounded-full border-2 border-muted/50 px-5 py-2 font-semibold hover:border-accent';
	const inputClass =
		'w-full rounded-lg border-2 border-muted/40 bg-bg px-3 py-2 focus:border-accent focus:outline-none';
	const savedClass =
		'inline-flex items-center gap-1.5 rounded-full bg-cat-make px-3 py-1 text-sm font-semibold text-black';

	const SOUND_CHOICES = [
		{ id: 'on', label: 'On' },
		{ id: 'off', label: 'Off' }
	];
</script>

<svelte:head>
	<title>Account settings | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-6">
	<h1 class="text-3xl font-bold">Account settings</h1>

	<div class="grid items-start gap-6 lg:grid-cols-2">
		<SettingsCard title="You" icon={UserIcon} colour="me">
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
		</SettingsCard>

		<SettingsCard title="Privacy" icon={ShieldCheckIcon} colour="club">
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
		</SettingsCard>

		<SettingsCard title="Motion" icon={ZapIcon} colour="make">
			<p class="mb-4 text-muted">
				Choose for each part of the site whether it moves. "Follow my browser" uses your browser's
				own "reduce motion" setting.
			</p>
			<form
				method="POST"
				action="?/motion"
				class="space-y-4"
				use:enhance={() =>
					async ({ result, update }) => {
						await update({ reset: false });
						// The page uses the new settings straight away, without a reload
						if (result.type === 'success' && result.data?.motion) {
							motion.set(result.data.motion);
							sound.play('menus', 'pop-small', 0.6);
						}
					}}
			>
				{#each MOTION_ASPECTS as aspect (aspect.id)}
					<ChoicePills
						name={aspect.id}
						label={aspect.label}
						help={aspect.help}
						options={MOTION_CHOICES}
						value={data.motion[aspect.id]}
						colour="make"
					/>
				{/each}
				<div class="flex flex-wrap items-center gap-3">
					<button class={buttonFor('make')}>Save motion settings</button>
					{#if form?.motionSaved}
						<p role="status" class={savedClass}><CheckIcon class="size-4" /> Saved</p>
					{/if}
				</div>
			</form>
		</SettingsCard>

		<SettingsCard title="Sound" icon={Volume2Icon} colour="sessions">
			<p class="mb-4 text-muted">
				Choose how loud the site is, and which parts make sound. Your browser only plays sound after
				you have clicked or tapped the page.
			</p>
			<form
				method="POST"
				action="?/sound"
				class="space-y-4"
				use:enhance={() =>
					async ({ result, update }) => {
						await update({ reset: false });
						if (result.type === 'success' && result.data?.sound) {
							sound.set(result.data.sound);
							sound.play('menus', 'pop-small', 0.6);
						}
					}}
			>
				<div class="space-y-1">
					<label for="sound-volume" class="font-semibold">Volume</label>
					<div class="flex items-center gap-3">
						{#if volume === 0}
							<VolumeXIcon class="size-6 shrink-0 text-cat-sessions-text" />
						{:else}
							<Volume2Icon class="size-6 shrink-0 text-cat-sessions-text" />
						{/if}
						<input
							id="sound-volume"
							type="range"
							name="volume"
							min="0"
							max="100"
							step="5"
							value={volume}
							oninput={(event) => (dragged = Number(event.currentTarget.value))}
							onchange={() => sound.preview('pop-small', volume)}
							class="h-3 w-full max-w-sm accent-cat-sessions"
						/>
						<output for="sound-volume" class="w-12 font-bold tabular-nums">{volume}%</output>
					</div>
				</div>
				{#each SOUND_ASPECTS as aspect (aspect.id)}
					<ChoicePills
						name={aspect.id}
						label={aspect.label}
						help={aspect.help}
						options={SOUND_CHOICES}
						value={data.sound[aspect.id]}
						colour="sessions"
					/>
				{/each}
				<div class="flex flex-wrap items-center gap-3">
					<button class={buttonFor('sessions')}>Save sound settings</button>
					{#if form?.soundSaved}
						<p role="status" class={savedClass}><CheckIcon class="size-4" /> Saved</p>
					{/if}
				</div>
			</form>
		</SettingsCard>

		<SettingsCard title="This browser" icon={MonitorIcon} colour="recent">
			<p class="mb-3">
				The site remembers your day or night choice, whether the sidebar is open, the pages you used
				lately and which My stats celebrations you have seen. This forgets all of them. You stay
				signed in.
			</p>
			<div class="flex flex-wrap items-center gap-3">
				<button type="button" onclick={clearSaved} class={quietButtonClass}>
					Clear saved settings
				</button>
				{#if cleared}
					<p role="status" class={savedClass}><CheckIcon class="size-4" /> Cleared</p>
				{/if}
			</div>
		</SettingsCard>

		<SettingsCard title="Password" icon={KeyRoundIcon} colour="me">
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
						class={inputClass}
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
						class={inputClass}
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
						class={inputClass}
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
				<button type="submit" class={buttonFor('me')}>Change password</button>
			</form>
		</SettingsCard>

		<SettingsCard title="Sign out" icon={LogOutIcon} colour="me">
			<div class="flex flex-wrap gap-3">
				<form method="POST" action="?/signout">
					<button type="submit" class={buttonFor('me')}>Sign out</button>
				</form>
				<form method="POST" action="?/signoutAll">
					<button type="submit" class={quietButtonClass}>Sign out everywhere</button>
				</form>
			</div>
			<p class="mt-3 text-sm text-muted">
				"Everywhere" ends every sign-in on every device, such as a phone or a computer you used
				once.
			</p>
		</SettingsCard>

		<SettingsCard title="Delete my account" icon={Trash2Icon} colour="mentor" danger>
			{#if deletionDay}
				<p class="mb-3 font-semibold">Your account will be deleted on {deletionDay}.</p>
				<p class="mb-3">Until then nothing is lost. If you change your mind, cancel now.</p>
				<form method="POST" action="?/cancelDelete">
					<button
						type="submit"
						class="rounded-full bg-red-700 px-5 py-2 font-semibold text-white hover:opacity-90"
					>
						Keep my account
					</button>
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
							class={inputClass}
						/>
					</div>
					{#if form?.deleteError}
						<p role="alert" class="text-sm font-semibold text-red-600">{form.deleteError}</p>
					{/if}
					<button
						type="submit"
						class="rounded-full bg-red-700 px-5 py-2 font-semibold text-white hover:opacity-90"
					>
						Delete my account
					</button>
				</form>
			{/if}
		</SettingsCard>
	</div>
</Page>
