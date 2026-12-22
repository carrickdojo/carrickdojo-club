<script lang="ts">
	// The account settings page, as a "bento box": a grid of tiles, each saying what is set now. A tile
	// opens its panel just below the grid (the page remembers which in the address, as #comfort and so
	// on, so a reload or a shared link opens the same panel). The Look tile goes to its own page.
	// Your name and email are hidden until you press Show, and hide again after a short while.
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BentoTile from '#lib/components/BentoTile.svelte';
	import ComfortPanel from '#lib/components/ComfortPanel.svelte';
	import Page from '#lib/components/Page.svelte';
	import SetIcon from '#lib/components/SetIcon.svelte';
	import SettingsCard from '#lib/components/SettingsCard.svelte';
	import { SIDEBAR_COOKIE_NAME } from '#lib/components/ui/sidebar/constants.js';
	import type { IconName } from '#lib/icons/lucide.ts';
	import { CREDIT_CHOICES, creditText, type CreditChoice } from '#lib/credit.ts';
	import { isDefaultLook, palette, PRESETS } from '#lib/look.ts';
	import { look } from '#lib/look.svelte.ts';
	import { MOTION_ASPECTS } from '#lib/motion.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { COLOURS, type ColourId } from '#lib/nav.ts';
	import { recent } from '#lib/nav-recent.svelte.ts';
	import { forgetCelebrations } from '#lib/stats-seen.ts';
	import { clearTheme } from '#lib/theme.ts';
	import { onMount, tick } from 'svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// ---- Which panel is open ----------------------------------------------------------------------
	const PANELS = ['you', 'comfort', 'credit', 'privacy', 'browser', 'security', 'delete'] as const;
	type PanelId = (typeof PANELS)[number];
	const PANEL_TITLES: Record<PanelId, { title: string; icon: IconName; colour: ColourId }> = {
		you: { title: 'You', icon: 'user', colour: 'me' },
		comfort: { title: 'Comfort: movement and sound', icon: 'zap', colour: 'make' },
		credit: { title: 'Credit: how your name is shown', icon: 'hand-heart', colour: 'club' },
		privacy: { title: 'Privacy', icon: 'shield-check', colour: 'club' },
		browser: { title: 'This browser', icon: 'monitor', colour: 'recent' },
		security: { title: 'Password and signing out', icon: 'key-round', colour: 'me' },
		delete: { title: 'Delete my account', icon: 'trash-2', colour: 'mentor' }
	};

	let open = $state<PanelId | null>(null);
	let panel = $state<HTMLElement>();
	let ready = $state(false);

	// Opens the panel named in the address, or the one a form just answered from (a form that reloads
	// the page, such as changing the password, shows its answer where it was asked)
	onMount(() => {
		const named = PANELS.find((id) => `#${id}` === location.hash);
		if (form?.passwordError || form?.passwordChanged) open = 'security';
		else if (form?.deleteError) open = 'delete';
		else if (form?.motionSaved || form?.soundSaved) open = 'comfort';
		else if (form?.creditSaved) open = 'credit';
		else if (named) open = named;
		ready = true;
	});

	async function choose(id: PanelId | null) {
		open = open === id ? null : id;
		shown = false;
		// Same page: only the #name after the address changes
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		if (ready) void replaceState(open ? `#${open}` : location.pathname, {});
		if (open) {
			await tick();
			panel?.focus();
			panel?.scrollIntoView({
				block: 'start',
				behavior: motion.allowed('screens') ? 'smooth' : 'auto'
			});
		}
	}

	// ---- Name and email, hidden until asked for ---------------------------------------------------
	let shown = $state(false);
	$effect(() => {
		if (!shown) return;
		const timer = setTimeout(() => (shown = false), 30_000);
		return () => clearTimeout(timer);
	});
	const maskedName = $derived(data.user.name.slice(0, 1) + '•••••');
	const maskedEmail = $derived.by(() => {
		const [name = '', domain = ''] = data.user.email.split('@');
		return `${name.slice(0, 1)}•••••@${domain}`;
	});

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

	// ---- What each tile says -----------------------------------------------------------------------
	const lookLine = $derived.by(() => {
		if (isDefaultLook(look.saved)) return 'The club look';
		const preset = PRESETS.find((p) => p.id === look.saved.preset)?.label ?? 'Custom';
		return `${preset} colours, ${look.saved.icons} icons`;
	});
	const swatch = $derived(palette(look.saved, look.mode));
	const movementChanged = $derived(
		MOTION_ASPECTS.filter((aspect) => data.motion[aspect.id] !== 'system').length
	);
	const comfortLine = $derived(
		`${movementChanged === 0 ? 'Movement follows your browser' : `${movementChanged} movement settings changed`}, sound ${data.sound.volume}%`
	);

	// What the Credit tile says (the saved choice), and the choice picked in its panel, which starts
	// as the saved one and shows an example before it is saved.
	const creditLine = $derived(CREDIT_CHOICES.find((choice) => choice.id === data.credit)?.label);
	// svelte-ignore state_referenced_locally
	let creditPicked = $state<CreditChoice>(data.credit);
	const creditExample = $derived(creditText(creditPicked, data.nickname) || 'no name shown');

	// Forgets what this browser saved for the site: the day or night choice, whether the sidebar
	// is open, the recent pages and the My stats celebrations seen. It does not sign you out.
	let cleared = $state(false);
	function clearSaved() {
		clearTheme();
		look.forgetCopy();
		recent.clear();
		forgetCelebrations();
		document.cookie = `${SIDEBAR_COOKIE_NAME}=; path=/; max-age=0`;
		cleared = true;
	}

	// Buttons are round and in the colour of their card; the quiet one has just an outline
	const buttonFor = (colour: ColourId) =>
		`rounded-full px-5 py-2 font-semibold transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100 ${COLOURS[colour].dot}`;
	const quietButtonClass =
		'rounded-full border-2 border-muted-foreground/50 px-5 py-2 font-semibold hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
	const inputClass =
		'w-full rounded-lg border-2 border-muted-foreground/40 bg-background px-3 py-2 focus:border-primary focus:outline-none';
	const savedClass =
		'inline-flex items-center gap-1.5 rounded-full bg-cat-make px-3 py-1 text-sm font-semibold text-black';
</script>

<svelte:head>
	<title>Account settings | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-6">
	<div>
		<h1 class="text-3xl font-bold">Account settings</h1>
		<p class="mt-1 text-muted-foreground">Pick a tile to see and change its settings.</p>
	</div>

	{#if deletionDay}
		<p
			role="status"
			class="rounded-xl border-2 border-destructive bg-destructive/5 p-3 font-semibold"
		>
			Your account will be deleted on {deletionDay}. You can still cancel under "Delete my account".
		</p>
	{/if}

	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
		<BentoTile
			title="My look"
			icon="palette"
			colour="learn"
			summary={lookLine}
			href={resolve('/(member)/account/look')}
			class="lg:col-span-3"
		>
			<span class="flex items-center gap-2" aria-hidden="true">
				{#each [swatch.primary, swatch.me, swatch.make, swatch.learn, swatch.sessions] as colour, index (index)}
					<span
						class="size-6 rounded-full border border-muted-foreground/40"
						style:background-color={colour}
					></span>
				{/each}
			</span>
		</BentoTile>
		<BentoTile
			title="Comfort"
			icon="zap"
			colour="make"
			summary={comfortLine}
			active={open === 'comfort'}
			controls="account-panel"
			onclick={() => choose('comfort')}
			class="lg:col-span-3"
		>
			<span class="flex items-center gap-2 text-muted-foreground" aria-hidden="true">
				<SetIcon name="zap" class="size-5" /> Movement
				<SetIcon name="volume-2" class="ml-2 size-5" /> Sound
			</span>
		</BentoTile>
		<BentoTile
			title="You"
			icon="user"
			colour="me"
			summary="Your name and email, hidden"
			active={open === 'you'}
			controls="account-panel"
			onclick={() => choose('you')}
			class="lg:col-span-2"
		/>
		<BentoTile
			title="Password"
			icon="key-round"
			colour="me"
			summary="Change it, or sign out"
			active={open === 'security'}
			controls="account-panel"
			onclick={() => choose('security')}
			class="lg:col-span-2"
		/>
		<BentoTile
			title="Privacy"
			icon="shield-check"
			colour="club"
			summary="What the site keeps about you"
			active={open === 'privacy'}
			controls="account-panel"
			onclick={() => choose('privacy')}
			class="lg:col-span-2"
		/>
		<BentoTile
			title="Credit"
			icon="hand-heart"
			colour="club"
			summary="Shown as: {creditLine}"
			active={open === 'credit'}
			controls="account-panel"
			onclick={() => choose('credit')}
			class="lg:col-span-2"
		/>
		<BentoTile
			title="This browser"
			icon="monitor"
			colour="recent"
			summary="Settings saved on this device"
			active={open === 'browser'}
			controls="account-panel"
			onclick={() => choose('browser')}
			class="lg:col-span-2"
		/>
		<BentoTile
			title="Delete my account"
			icon="trash-2"
			colour="mentor"
			summary={deletionDay ? `Deleting on ${deletionDay}` : 'You have time to change your mind'}
			active={open === 'delete'}
			controls="account-panel"
			onclick={() => choose('delete')}
			danger
			class="lg:col-span-2"
		/>
	</div>

	<div id="account-panel" bind:this={panel} tabindex="-1" class="scroll-mt-4 outline-none">
		{#if open}
			{@const info = PANEL_TITLES[open]}
			<SettingsCard
				title={info.title}
				icon={info.icon}
				colour={info.colour}
				danger={open === 'delete'}
			>
				<div class="mb-4 flex justify-end">
					<button type="button" class={quietButtonClass} onclick={() => choose(null)}>
						<SetIcon name="x" class="mr-1 inline size-4" />Close
					</button>
				</div>

				{#if open === 'you'}
					<dl class="space-y-2">
						<div>
							<dt class="text-sm text-muted-foreground">Name</dt>
							<dd class="font-semibold">{shown ? data.user.name : maskedName}</dd>
						</div>
						<div>
							<dt class="text-sm text-muted-foreground">Email</dt>
							<dd class="font-semibold">{shown ? data.user.email : maskedEmail}</dd>
						</div>
					</dl>
					<div class="mt-4 flex flex-wrap items-center gap-3">
						<button
							type="button"
							class={buttonFor('me')}
							aria-pressed={shown}
							onclick={() => (shown = !shown)}
						>
							<SetIcon name={shown ? 'eye-off' : 'eye'} class="mr-1 inline size-4" />
							{shown ? 'Hide my details' : 'Show my details'}
						</button>
						<p class="text-sm text-muted-foreground" role="status">
							{shown
								? 'They hide again in 30 seconds.'
								: 'Hidden, so nobody looking at your screen can see them.'}
						</p>
					</div>
				{:else if open === 'comfort'}
					<ComfortPanel
						motionSettings={data.motion}
						soundSettings={data.sound}
						motionSaved={!!form?.motionSaved}
						soundSaved={!!form?.soundSaved}
					/>
				{:else if open === 'credit'}
					<p class="mb-3">
						When you share something you made, such as a sound, other members see who made it. Pick
						how. This is your choice for everything you share, and you can change it for one thing
						at a time on that thing's own page. Only your nickname is ever used, never your real
						name or email.
					</p>
					<form method="POST" action="?/credit" class="space-y-3">
						<fieldset class="space-y-2">
							<legend class="sr-only">How you are credited</legend>
							{#each CREDIT_CHOICES as choice (choice.id)}
								<label class="flex items-start gap-2">
									<input
										type="radio"
										name="credit"
										value={choice.id}
										bind:group={creditPicked}
										class="mt-1"
									/>
									<span>
										<span class="font-semibold">{choice.label}</span>
										<span class="block text-sm text-muted-foreground">{choice.help}</span>
									</span>
								</label>
							{/each}
						</fieldset>
						<p class="text-sm" aria-live="polite">
							It would say: <strong>{creditExample}</strong>
						</p>
						<div class="flex flex-wrap items-center gap-3">
							<button type="submit" class={buttonFor('club')}>Save</button>
							{#if form?.creditSaved}
								<p role="status" class={savedClass}>
									<SetIcon name="check" class="size-4" /> Saved
								</p>
							{/if}
						</div>
					</form>
				{:else if open === 'privacy'}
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
				{:else if open === 'browser'}
					<p class="mb-3">
						The site remembers your day or night choice, a copy of your look, whether the sidebar is
						open, the pages you used lately and which My stats celebrations you have seen. This
						forgets all of them. You stay signed in.
					</p>
					<div class="flex flex-wrap items-center gap-3">
						<button type="button" onclick={clearSaved} class={quietButtonClass}>
							Clear saved settings
						</button>
						{#if cleared}
							<p role="status" class={savedClass}>
								<SetIcon name="check" class="size-4" /> Cleared
							</p>
						{/if}
					</div>
				{:else if open === 'security'}
					<div class="grid gap-8 lg:grid-cols-2">
						<div>
							<h3 class="mb-3 text-lg font-bold">Change my password</h3>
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
									<p role="alert" class="text-sm font-semibold text-destructive">
										{form.passwordError}
									</p>
								{/if}
								{#if form?.passwordChanged}
									<p role="status" class="text-sm font-semibold">
										Your password is changed. Other devices were signed out.
									</p>
								{/if}
								<button type="submit" class={buttonFor('me')}>Change password</button>
							</form>
						</div>
						<div>
							<h3 class="mb-3 text-lg font-bold">Sign out</h3>
							<div class="flex flex-wrap gap-3">
								<form method="POST" action="?/signout">
									<button type="submit" class={buttonFor('me')}>Sign out</button>
								</form>
								<form method="POST" action="?/signoutAll">
									<button type="submit" class={quietButtonClass}>Sign out everywhere</button>
								</form>
							</div>
							<p class="mt-3 text-sm text-muted-foreground">
								"Everywhere" ends every sign-in on every device, such as a phone or a computer you
								used once.
							</p>
						</div>
					</div>
				{:else if open === 'delete'}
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
							You have {data.graceDays} days to change your mind. Until then you can still sign in and
							cancel. After that it cannot be undone.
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
								<p role="alert" class="text-sm font-semibold text-destructive">
									{form.deleteError}
								</p>
							{/if}
							<button
								type="submit"
								class="rounded-full bg-red-700 px-5 py-2 font-semibold text-white hover:opacity-90"
							>
								Delete my account
							</button>
						</form>
					{/if}
				{/if}
			</SettingsCard>
		{/if}
	</div>
</Page>
