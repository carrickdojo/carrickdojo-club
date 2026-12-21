<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// The Look page. Everything you change here is worn by the whole page straight away (a live
	// preview), and goes back to the saved look if you leave without saving. Saving keeps it on your
	// profile, and the site wears it everywhere you are signed in, public pages included.
	import { enhance } from '$app/forms';
	import { beforeNavigate, goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { icons } from '#lib/icons.svelte.ts';
	import { GALLERY, type GalleryLook } from '#lib/look-gallery.ts';
	import { makeShareCode, readShareCode } from '#lib/look-share.ts';
	import { onMount } from 'svelte';
	import { look as lookStore } from '#lib/look.svelte.ts';
	import {
		ART_PATTERNS,
		ART_STRENGTHS,
		CAT_KEYS,
		checks,
		COLOUR_LABELS,
		DEFAULT_LOOK,
		FONT_GROUPS,
		FONTS,
		ICON_SETS,
		isReadable,
		palette,
		PRESETS,
		RADIUS_CHOICES,
		type ArtPatternId,
		type ArtStrengthId,
		TEXT_SIZES,
		type TextSizeId,
		type EditableKey,
		type Fonts,
		type IconSetId,
		type Look,
		type Overrides,
		type Radius
	} from '#lib/look.ts';
	import { COLOURS, type ColourId } from '#lib/nav.ts';
	import { sound } from '#lib/sound.svelte.ts';
	import { setTheme, type Theme } from '#lib/theme.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';
	import SettingsCard from '#lib/components/SettingsCard.svelte';

	let { data, form }: PageProps = $props();

	// What you have changed and not saved yet. Until you change something it is the saved look.
	let edited = $state<Look>();
	const draft = $derived(edited ?? data.look);
	const changed = $derived(JSON.stringify(draft) !== JSON.stringify(data.look));

	// Day or night, whichever the site is showing. You edit the one that is showing.
	const mode = $derived(lookStore.mode);
	const pal = $derived(palette(draft, mode));
	const report = $derived(checks(pal));
	// Both halves must be readable before it can be saved, so none can lock you out of reading
	const readable = $derived(
		isReadable(palette(draft, 'day')) && isReadable(palette(draft, 'night'))
	);

	// The page wears the draft as you go, and goes back to the saved look when you leave
	$effect(() => {
		lookStore.preview(draft);
	});
	$effect(() => () => lookStore.revert());

	const withMode = (own: Overrides): Look =>
		mode === 'day' ? { ...draft, day: own } : { ...draft, night: own };

	function pickPreset(id: string) {
		edited = { ...draft, preset: id, day: {}, night: {} };
	}
	function pickRadius(id: Radius) {
		edited = { ...draft, radius: id };
	}
	function pickFont(role: keyof Fonts, id: string) {
		edited = { ...draft, fonts: { ...draft.fonts, [role]: id } };
	}
	function pickIcons(id: IconSetId) {
		edited = { ...draft, icons: id };
	}
	function pickArt(pattern: ArtPatternId) {
		edited = { ...draft, art: { ...draft.art, pattern } };
	}
	function pickStrength(strength: ArtStrengthId) {
		edited = { ...draft, art: { ...draft.art, strength } };
	}
	// The sample tiles show each set, so they are loaded for this page
	$effect(() => {
		void icons.load('phosphor');
		void icons.load('pixel');
	});
	const SAMPLE_ICONS = ['smile', 'palette', 'gamepad-2', 'trophy', 'terminal', 'shapes'] as const;

	function pickText(id: TextSizeId) {
		edited = { ...draft, text: id };
	}

	// ---- Quick starts -------------------------------------------------------------------------
	const pickOne = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
	function surpriseMe() {
		const fonts = {
			body: pickOne(FONTS.filter((f) => !f.headingOnly)).id,
			heading: pickOne(FONTS).id
		};
		const pattern = pickOne(ART_PATTERNS).id;
		edited = {
			...draft,
			preset: pickOne(PRESETS).id,
			day: {},
			night: {},
			radius: pickOne(RADIUS_CHOICES).id,
			fonts,
			icons: pickOne(ICON_SETS).id,
			art: { pattern, strength: pickOne(ART_STRENGTHS).id }
		};
	}
	// The high-contrast colours, and no pattern behind the words
	function highContrast() {
		edited = {
			...draft,
			preset: 'contrast',
			day: {},
			night: {},
			art: { ...draft.art, pattern: 'none' }
		};
	}
	// Atkinson Hyperlegible was designed for low vision and has very distinct letter shapes
	function easyToRead() {
		edited = {
			...draft,
			fonts: { body: 'atkinson', heading: 'atkinson' },
			text: 'large',
			art: { ...draft.art, pattern: 'none' }
		};
	}

	// ---- Tabs ---------------------------------------------------------------------------------
	const TABS = [
		{ id: 'colours', label: 'Colours', icon: 'palette' },
		{ id: 'type', label: 'Type', icon: 'type' },
		{ id: 'style', label: 'Style', icon: 'shapes' },
		{ id: 'gallery', label: 'Gallery and sharing', icon: 'images' }
	] as const;
	let tab = $state<(typeof TABS)[number]['id']>('colours');
	function tabKeys(event: KeyboardEvent) {
		const at = TABS.findIndex((t) => t.id === tab);
		const next =
			event.key === 'ArrowRight' ? at + 1 : event.key === 'ArrowLeft' ? at - 1 : undefined;
		if (next === undefined) return;
		event.preventDefault();
		const target = TABS[(next + TABS.length) % TABS.length];
		tab = target.id;
		document.getElementById(`tab-${target.id}`)?.focus();
	}

	// ---- Leaving with changes not saved ------------------------------------------------------
	let leaving = false;
	let askLeave = $state<URL>();
	beforeNavigate(({ cancel, to, type }) => {
		if (leaving || !changed) return;
		cancel();
		// A reload or closing the tab gets the browser's own question; a link gets ours
		if (type !== 'leave' && to) askLeave = to.url;
	});
	function close() {
		const account = new URL(resolve('/(member)/account'), location.href);
		if (changed) askLeave = account;
		else void goto(resolve('/(member)/account'));
	}
	function leaveNow() {
		leaving = true;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the address of a link the member already pressed
		if (askLeave) void goto(askLeave);
	}
	let confirmReset = $state(false);

	// ---- Gallery and sharing ------------------------------------------------------------------
	// What is being tried: a club look from the gallery, or one a friend shared (nothing is saved
	// until Save my look)
	let trying = $state<string>();
	function tryGallery(item: GalleryLook) {
		edited = item.look;
		trying = `the "${item.name}" look`;
	}
	let shareLink = $state<string>();
	let copied = $state(false);
	function makeLink() {
		const url = new URL(resolve('/(member)/account/look'), location.href);
		url.searchParams.set('look', makeShareCode(draft));
		shareLink = url.href;
		copied = false;
	}
	async function copyLink() {
		if (!shareLink) return;
		try {
			await navigator.clipboard.writeText(shareLink);
			copied = true;
		} catch {
			// Not allowed here: the link is in the box to select and copy by hand
		}
	}
	let pasted = $state('');
	let pasteProblem = $state(false);
	function tryPasted() {
		const found = readShareCode(pasted);
		pasteProblem = !found;
		if (!found) return;
		edited = found;
		trying = "a friend's look";
		pasted = '';
	}
	// A shared link opens the Look page with the look ready to try
	onMount(() => {
		const code = page.url.searchParams.get('look');
		if (code === null) return;
		const found = readShareCode(code);
		if (found) {
			edited = found;
			trying = "a friend's look";
		} else {
			pasteProblem = true;
			tab = 'gallery';
		}
		// Same page: only the ?look= part of the address goes
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void replaceState(location.pathname, {});
	});

	function setColour(key: EditableKey, value: string) {
		edited = withMode({ ...draft[mode], [key]: value });
	}
	function resetColour(key: EditableKey) {
		const own = { ...draft[mode] };
		delete own[key];
		edited = withMode(own);
	}
	function show(theme: Theme) {
		setTheme(theme);
	}

	const MAIN_KEYS: EditableKey[] = ['background', 'foreground', 'primary', 'destructive'];
	const LEVEL_WORDS = { good: 'Good', fair: 'Fair', low: 'Too low' };
	const CATEGORY_IDS: ColourId[] = ['me', 'make', 'learn', 'sessions', 'mentor', 'club', 'recent'];

	const buttonClass =
		'inline-flex items-center gap-2 rounded-full px-5 py-2 font-semibold transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 motion-reduce:transition-none motion-reduce:hover:scale-100';
	const quietButtonClass =
		'inline-flex items-center gap-2 rounded-full border-2 border-muted-foreground/50 px-5 py-2 font-semibold hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50';
	const pillClass =
		'cursor-pointer rounded-full border-2 border-muted-foreground/40 bg-background px-4 py-1.5 text-sm font-semibold transition-transform hover:scale-105 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary has-checked:border-transparent has-checked:bg-cat-me has-checked:text-black motion-reduce:transition-none motion-reduce:hover:scale-100';
	const savedClass =
		'inline-flex items-center gap-1.5 rounded-full bg-cat-make px-3 py-1 text-sm font-semibold text-black';
</script>

<svelte:head>
	<title>My look | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-6">
	<div>
		<p class="text-sm">
			<a href={resolve('/(member)/account')} class="font-semibold text-primary underline">
				&larr; Account settings
			</a>
		</p>
		<h1 class="text-3xl font-bold">My look</h1>
		<p class="mt-1 text-muted-foreground">
			Choose how the site looks for you. Every change shows on this page straight away. Nothing is
			kept until you press <strong>Save my look</strong>, and you can go back to the club look at
			any time.
		</p>
	</div>

	{#if trying && changed}
		<p role="status" class="rounded-xl border-2 border-primary bg-primary/10 p-3 font-semibold">
			You are trying {trying}. Press Save my look to keep it, or Undo my changes to leave it.
		</p>
	{/if}

	<section
		aria-labelledby="quick-heading"
		class="rounded-2xl border-2 border-muted-foreground/30 bg-card p-4"
	>
		<h2 id="quick-heading" class="mb-2 text-lg font-bold">Quick starts</h2>
		<div class="flex flex-wrap gap-3">
			<button type="button" class={quietButtonClass} onclick={surpriseMe}>
				<SetIcon name="shuffle" class="size-4" /> Surprise me
			</button>
			<button type="button" class={quietButtonClass} onclick={highContrast}>
				<SetIcon name="eye" class="size-4" /> High contrast
			</button>
			<button type="button" class={quietButtonClass} onclick={easyToRead}>
				<SetIcon name="glasses" class="size-4" /> Easy to read
			</button>
		</div>
		<p class="mt-2 text-sm text-muted-foreground">
			Each one only changes what you see here. Press Save my look to keep it.
		</p>
	</section>

	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
		<div class="space-y-4">
			<div role="tablist" aria-label="What to change" class="flex flex-wrap gap-2">
				{#each TABS as item (item.id)}
					<button
						type="button"
						role="tab"
						id="tab-{item.id}"
						aria-selected={tab === item.id}
						aria-controls="look-panel"
						tabindex={tab === item.id ? 0 : -1}
						onclick={() => (tab = item.id)}
						onkeydown={tabKeys}
						class="inline-flex items-center gap-2 rounded-full border-2 px-5 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary {tab ===
						item.id
							? 'border-transparent bg-primary text-primary-foreground'
							: 'border-muted-foreground/40 hover:border-primary'}"
					>
						<SetIcon name={item.icon} class="size-4" />
						{item.label}
					</button>
				{/each}
			</div>

			<div
				role="tabpanel"
				id="look-panel"
				aria-labelledby="tab-{tab}"
				class="grid items-start gap-6 lg:grid-cols-2"
			>
				{#if tab === 'colours'}
					<SettingsCard title="Colour scheme" icon="palette" colour="me">
						<p class="mb-3 text-muted-foreground">
							Pick one to start from. You can change any colour after.
						</p>
						<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
							{#each PRESETS as preset (preset.id)}
								{@const swatch = palette({ ...DEFAULT_LOOK, preset: preset.id }, mode)}
								<button
									type="button"
									onclick={() => pickPreset(preset.id)}
									aria-pressed={draft.preset === preset.id}
									class="rounded-xl border-2 p-3 text-left transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100 {draft.preset ===
									preset.id
										? 'border-primary'
										: 'border-muted-foreground/30'}"
									style:background-color={swatch.background}
									style:color={swatch.foreground}
								>
									<span class="flex gap-1" aria-hidden="true">
										<span class="size-4 rounded-full" style:background-color={swatch.primary}
										></span>
										<span class="size-4 rounded-full" style:background-color={swatch.me}></span>
										<span class="size-4 rounded-full" style:background-color={swatch.make}></span>
										<span class="size-4 rounded-full" style:background-color={swatch.learn}></span>
									</span>
									<span class="mt-2 flex items-center gap-1 font-bold">
										{preset.label}
										{#if draft.preset === preset.id}<SetIcon name="check" class="size-4" />{/if}
									</span>
									<span class="block text-xs" style:color={swatch.mutedForeground}>
										{preset.blurb}
									</span>
								</button>
							{/each}
						</div>
					</SettingsCard>
					<SettingsCard title="Your colours" icon="palette" colour="learn" class="lg:col-span-2">
						<div class="mb-4 flex flex-wrap items-center gap-3">
							<p class="text-muted-foreground">
								You are changing the <strong>{mode}</strong> colours. Day and night each keep their own.
							</p>
							<div class="flex gap-2">
								<button
									type="button"
									class={quietButtonClass}
									aria-pressed={mode === 'day'}
									onclick={() => show('day')}
								>
									<SetIcon name="sun" class="size-4" /> Show day
								</button>
								<button
									type="button"
									class={quietButtonClass}
									aria-pressed={mode === 'night'}
									onclick={() => show('night')}
								>
									<SetIcon name="moon" class="size-4" /> Show night
								</button>
							</div>
						</div>

						<div class="grid gap-6 md:grid-cols-2">
							{#each [{ title: 'Main colours', keys: MAIN_KEYS }, { title: 'Category colours', keys: [...CAT_KEYS] }] as group (group.title)}
								<div>
									<h3 class="mb-2 font-bold">{group.title}</h3>
									<ul class="space-y-2">
										{#each group.keys as key (key)}
											<li class="flex items-center gap-3">
												<input
													type="color"
													id="colour-{key}"
													value={pal[key]}
													oninput={(event) => setColour(key, event.currentTarget.value)}
													class="size-10 shrink-0 cursor-pointer rounded-full border-2 border-muted-foreground/40 bg-transparent p-0.5"
												/>
												<label for="colour-{key}" class="min-w-0 flex-1">
													<span class="block font-semibold">{COLOUR_LABELS[key].label}</span>
													<span class="block text-sm text-muted-foreground">
														{COLOUR_LABELS[key].help}
													</span>
												</label>
												<code class="text-sm">{pal[key]}</code>
												{#if draft[mode][key]}
													<button
														type="button"
														class="rounded-full border-2 border-muted-foreground/40 px-3 py-1 text-xs font-semibold hover:border-primary"
														onclick={() => resetColour(key)}
														aria-label="Put the {COLOUR_LABELS[key].label} colour back"
													>
														Undo
													</button>
												{/if}
											</li>
										{/each}
									</ul>
								</div>
							{/each}
						</div>
						<p class="mt-4 text-sm text-muted-foreground">
							The quiet text colour and the words on the accent are worked out for you, so they stay
							easy to read.
						</p>
					</SettingsCard>
					<SettingsCard title="Can you read it?" icon="eye" colour="club">
						<p class="mb-3 text-muted-foreground">
							A number of 4.5 or more is <strong>good</strong>, 3 or more is <strong>fair</strong>
							(fine for big words and icons), and under 3 is <strong>too low</strong>. The first
							three must be fair or better before you can save.
						</p>
						<ul class="space-y-1.5">
							{#each report as check (check.id)}
								<li
									class="flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 {check.level ===
									'low'
										? 'border-2 border-destructive'
										: 'bg-muted'}"
								>
									<span>{check.label}{check.required ? ' *' : ''}</span>
									<span class="font-semibold">
										{check.ratio.toFixed(1)} &middot; {LEVEL_WORDS[check.level]}
									</span>
								</li>
							{/each}
						</ul>
						<p class="mt-2 text-sm text-muted-foreground">* must be fair or better</p>
						{#if !readable}
							<p role="alert" class="mt-3 font-semibold text-destructive">
								Day or night would be too hard to read. Change a colour, or pick a colour scheme, to
								save.
							</p>
						{/if}
					</SettingsCard>
				{:else if tab === 'type'}
					<SettingsCard title="Fonts" icon="type" colour="me" class="lg:col-span-2">
						<p class="mb-4 text-muted-foreground">
							Pick one font for the words you read and one for the headings. Each name is shown in
							its own font. Some fonts are fun but hard to read in long text, so they are only for
							headings.
						</p>
						<div class="grid gap-6 md:grid-cols-2">
							{#each ['body', 'heading'] as const as role (role)}
								<fieldset>
									<legend class="mb-2 font-bold">
										{role === 'body' ? 'Words you read' : 'Headings'}
									</legend>
									{#each FONT_GROUPS as group (group.id)}
										<p class="mt-3 mb-1 text-sm font-semibold text-muted-foreground">
											{group.label}
										</p>
										<div class="flex flex-wrap gap-2">
											{#each FONTS.filter((f) => f.group === group.id && (role === 'heading' || !f.headingOnly)) as font (font.id)}
												<label class={pillClass}>
													<input
														type="radio"
														class="sr-only"
														name="font-{role}"
														value={font.id}
														checked={draft.fonts[role] === font.id}
														onchange={() => pickFont(role, font.id)}
													/>
													<span style:font-family={font.stack}>{font.label}</span>
												</label>
											{/each}
										</div>
									{/each}
								</fieldset>
							{/each}
						</div>
					</SettingsCard>
					<SettingsCard title="Text size" icon="type" colour="sessions">
						<p class="mb-3 text-muted-foreground">
							Make all the words on the site bigger. This works with your browser's own zoom.
						</p>
						<fieldset class="flex flex-wrap gap-2">
							<legend class="sr-only">Text size</legend>
							{#each TEXT_SIZES as size (size.id)}
								<label class={pillClass}>
									<input
										type="radio"
										class="sr-only"
										name="text-size"
										value={size.id}
										checked={draft.text === size.id}
										onchange={() => pickText(size.id)}
									/>
									{size.label}
								</label>
							{/each}
						</fieldset>
					</SettingsCard>
				{:else if tab === 'gallery'}
					<SettingsCard title="Club gallery" icon="images" colour="learn" class="lg:col-span-2">
						<p class="mb-3 text-muted-foreground">
							Looks made by the club. Press one to try it. Nothing is kept until you press Save my
							look.
						</p>
						<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
							{#each GALLERY as item (item.id)}
								{@const swatch = palette(item.look, mode)}
								{@const heading = FONTS.find((f) => f.id === item.look.fonts.heading)}
								{@const body = FONTS.find((f) => f.id === item.look.fonts.body)}
								<li>
									<button
										type="button"
										onclick={() => tryGallery(item)}
										class="h-full w-full rounded-xl border-2 border-muted-foreground/30 p-3 text-left transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100"
										style:background-color={swatch.background}
										style:color={swatch.foreground}
									>
										<span class="flex gap-1" aria-hidden="true">
											{#each [swatch.primary, swatch.me, swatch.make, swatch.learn] as colour, index (index)}
												<span class="size-4 rounded-full" style:background-color={colour}></span>
											{/each}
										</span>
										<span
											class="mt-2 block text-lg font-bold"
											style:font-family={heading?.stack}
											style:color={swatch.foreground}
										>
											{item.name}
										</span>
										<span class="block text-sm" style:font-family={body?.stack}>{item.blurb}</span>
									</button>
								</li>
							{/each}
						</ul>
					</SettingsCard>

					<SettingsCard title="Share my look" icon="share-2" colour="make">
						<p class="mb-3 text-muted-foreground">
							Make a link for a friend who has an account. It holds only the look (colours, fonts,
							icons, art and shape), never your name or email.
						</p>
						<button
							type="button"
							class="{buttonClass} bg-primary text-primary-foreground"
							onclick={makeLink}
						>
							<SetIcon name="share-2" class="size-4" /> Make a link for what I see now
						</button>
						{#if shareLink}
							<div class="mt-3 space-y-2">
								<label for="share-link" class="block text-sm font-semibold">Your link</label>
								<input
									id="share-link"
									readonly
									value={shareLink}
									onfocus={(event) => event.currentTarget.select()}
									class="w-full rounded-lg border-2 border-muted-foreground/40 bg-background px-3 py-2 font-mono text-sm"
								/>
								<div class="flex flex-wrap items-center gap-3">
									<button type="button" class={quietButtonClass} onclick={copyLink}>
										<SetIcon name="copy" class="size-4" /> Copy the link
									</button>
									{#if copied}
										<p role="status" class={savedClass}>
											<SetIcon name="check" class="size-4" /> Copied
										</p>
									{/if}
								</div>
							</div>
						{/if}
					</SettingsCard>

					<SettingsCard title="Try a friend's look" icon="download" colour="sessions">
						<p class="mb-3 text-muted-foreground">
							Paste a link or a code a friend gave you. You will see it first and can undo it.
						</p>
						<form
							class="space-y-2"
							onsubmit={(event) => {
								event.preventDefault();
								tryPasted();
							}}
						>
							<label for="paste-look" class="block text-sm font-semibold">Link or code</label>
							<input
								id="paste-look"
								bind:value={pasted}
								autocomplete="off"
								spellcheck="false"
								class="w-full rounded-lg border-2 border-muted-foreground/40 bg-background px-3 py-2 font-mono text-sm"
							/>
							<button type="submit" class={quietButtonClass} disabled={pasted.trim() === ''}>
								<SetIcon name="play" class="size-4" /> Try it
							</button>
							{#if pasteProblem}
								<p role="alert" class="text-sm font-semibold text-destructive">
									That did not work. Check that you copied the whole link or code.
								</p>
							{/if}
						</form>
					</SettingsCard>
				{:else}
					<SettingsCard title="Shape" icon="shapes" colour="make">
						<p class="mb-3 text-muted-foreground">
							How round the corners of cards and buttons are.
						</p>
						<fieldset class="flex flex-wrap gap-2">
							<legend class="sr-only">Corners</legend>
							{#each RADIUS_CHOICES as choice (choice.id)}
								<label class={pillClass}>
									<input
										type="radio"
										class="sr-only"
										name="radius"
										value={choice.id}
										checked={draft.radius === choice.id}
										onchange={() => pickRadius(choice.id)}
									/>
									{choice.label}
								</label>
							{/each}
						</fieldset>
					</SettingsCard>
					<SettingsCard title="Icons" icon="shapes" colour="make">
						<p class="mb-3 text-muted-foreground">The little pictures in the menus and buttons.</p>
						<div class="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
							{#each ICON_SETS as set (set.id)}
								<label
									class="cursor-pointer rounded-xl border-2 p-3 transition-transform hover:scale-105 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100 {draft.icons ===
									set.id
										? 'border-primary'
										: 'border-muted-foreground/30'}"
								>
									<input
										type="radio"
										class="sr-only"
										name="icon-set"
										value={set.id}
										checked={draft.icons === set.id}
										onchange={() => pickIcons(set.id)}
									/>
									<span class="flex flex-wrap gap-1.5" aria-hidden="true">
										{#each SAMPLE_ICONS as name (name)}
											<SetIcon {name} set={set.id} class="size-5" />
										{/each}
									</span>
									<span class="mt-2 flex items-center gap-1 font-bold">
										{set.label}
										{#if draft.icons === set.id}<SetIcon name="check" class="size-4" />{/if}
									</span>
									<span class="block text-xs text-muted-foreground">{set.blurb}</span>
								</label>
							{/each}
						</div>
					</SettingsCard>
					<SettingsCard title="Background art" icon="image" colour="learn">
						<p class="mb-3 text-muted-foreground">
							A pattern behind the page, in your colours. Cards and words stay on a plain
							background.
						</p>
						<fieldset class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
							<legend class="sr-only">Pattern</legend>
							{#each ART_PATTERNS as pattern (pattern.id)}
								<label
									class="cursor-pointer rounded-xl border-2 p-2 text-center text-sm font-semibold transition-transform hover:scale-105 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:scale-100 {draft
										.art.pattern === pattern.id
										? 'border-primary'
										: 'border-muted-foreground/30'}"
								>
									<input
										type="radio"
										class="sr-only"
										name="art-pattern"
										value={pattern.id}
										checked={draft.art.pattern === pattern.id}
										onchange={() => pickArt(pattern.id)}
									/>
									<span
										class="mb-1 block h-14 rounded-lg border border-muted-foreground/30 bg-background art-{pattern.id}"
										aria-hidden="true"
									></span>
									{pattern.label}
								</label>
							{/each}
						</fieldset>
						<fieldset class="mt-4 flex flex-wrap items-center gap-2">
							<legend class="mb-1 text-sm font-semibold">How strong</legend>
							{#each ART_STRENGTHS as strength (strength.id)}
								<label class={pillClass}>
									<input
										type="radio"
										class="sr-only"
										name="art-strength"
										value={strength.id}
										checked={draft.art.strength === strength.id}
										disabled={draft.art.pattern === 'none'}
										onchange={() => pickStrength(strength.id)}
									/>
									{strength.label}
								</label>
							{/each}
						</fieldset>
					</SettingsCard>
				{/if}
			</div>
		</div>

		<div class="xl:sticky xl:top-4">
			<SettingsCard title="How it looks" icon="eye" colour="sessions">
				<div class="space-y-4">
					<p class="font-heading text-xl font-bold">A heading, in your heading font</p>
					<p>Words you read, in your body font: Áine, Pádraig, Éabha and Seán wrote “Hello”.</p>
					<div class="flex flex-wrap gap-3">
						<button type="button" class="{buttonClass} bg-primary text-primary-foreground">
							Main button
						</button>
						<button type="button" class={quietButtonClass}>Quiet button</button>
					</div>
					<p>
						Some words with <span class="font-semibold text-primary underline">a link</span>, and
						<span class="text-muted-foreground">some quiet words</span>.
						<span class="font-semibold text-destructive">Something went wrong.</span>
					</p>
					<div class="flex flex-wrap gap-2">
						{#each CATEGORY_IDS as id (id)}
							<span class="rounded-full px-3 py-1 text-sm font-semibold {COLOURS[id].dot}">
								{id}
							</span>
						{/each}
					</div>
					<div class="flex flex-wrap gap-2">
						{#each CATEGORY_IDS as id (id)}
							<span class="text-sm font-semibold {COLOURS[id].text}">{id}</span>
						{/each}
					</div>
					<div class="rounded-xl border-2 border-muted-foreground/30 bg-card p-4">
						A card, with the corners you chose.
					</div>
				</div>
			</SettingsCard>
		</div>
	</div>

	<details class="rounded-2xl border-2 border-muted-foreground/30 p-4">
		<summary
			class="cursor-pointer font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
		>
			Start again
		</summary>
		<div class="mt-3 space-y-3">
			<p>
				This forgets the look you saved and goes back to the club's own look: its colours, fonts,
				icons and shape, with no pattern.
			</p>
			{#if !confirmReset}
				<button type="button" class={quietButtonClass} onclick={() => (confirmReset = true)}>
					<SetIcon name="rotate-ccw" class="size-4" /> Go back to the club look
				</button>
			{:else}
				<p role="alert" class="font-semibold">Are you sure? Your saved look will be forgotten.</p>
				<div class="flex flex-wrap gap-3">
					<form
						method="POST"
						action="?/reset"
						use:enhance={() =>
							async ({ result, update }) => {
								await update({ reset: false });
								if (result.type === 'success' && result.data?.look) {
									lookStore.set(result.data.look);
									edited = undefined;
									confirmReset = false;
									sound.play('menus', 'pop-small', 0.6);
								}
							}}
					>
						<button class="{buttonClass} bg-destructive text-white">
							Yes, go back to the club look
						</button>
					</form>
					<button type="button" class={quietButtonClass} onclick={() => (confirmReset = false)}>
						No, keep my look
					</button>
				</div>
			{/if}
			{#if form?.reset && !confirmReset}
				<p role="status" class={savedClass}>
					<SetIcon name="check" class="size-4" /> Your look was reset
				</p>
			{/if}
		</div>
	</details>

	<div class="h-24" aria-hidden="true"></div>

	<div
		class="sticky bottom-3 z-10 space-y-3 rounded-2xl border-2 border-muted-foreground/40 bg-background p-3 shadow-lg"
	>
		{#if askLeave}
			<div role="alert" class="flex flex-wrap items-center gap-3">
				<p class="font-semibold">You have changes that are not saved.</p>
				<button type="button" class="{buttonClass} bg-destructive text-white" onclick={leaveNow}>
					Leave without saving
				</button>
				<button type="button" class={quietButtonClass} onclick={() => (askLeave = undefined)}>
					Keep editing
				</button>
			</div>
		{/if}
		<div class="flex flex-wrap items-center gap-3">
			<form
				method="POST"
				action="?/save"
				class="flex items-center gap-3"
				use:enhance={() =>
					async ({ result, update }) => {
						await update({ reset: false });
						if (result.type === 'success' && result.data?.look) {
							lookStore.set(result.data.look);
							edited = undefined;
							sound.play('menus', 'pop-small', 0.6);
						}
					}}
			>
				<input type="hidden" name="look" value={JSON.stringify(draft)} />
				<button
					class="{buttonClass} bg-primary text-primary-foreground"
					disabled={!changed || !readable}
				>
					Save my look
				</button>
				{#if form?.saved && !changed}
					<p role="status" class={savedClass}><SetIcon name="check" class="size-4" /> Saved</p>
				{/if}
			</form>
			<button
				type="button"
				class={quietButtonClass}
				disabled={!changed}
				onclick={() => (edited = undefined)}
			>
				<SetIcon name="undo-2" class="size-4" /> Undo my changes
			</button>
			<button type="button" class="{quietButtonClass} ml-auto" onclick={close}>
				<SetIcon name="x" class="size-4" /> Close
			</button>
		</div>
	</div>
</Page>
