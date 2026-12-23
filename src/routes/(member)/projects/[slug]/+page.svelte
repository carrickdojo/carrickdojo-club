<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	// One project. The owner can share it, change its settings or delete it. Anyone else it is
	// shared with can look at it, and copy it if the owner allows. The editor for each kind of
	// project comes with the tool for that kind.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import PixelEditor from '#lib/components/PixelEditor.svelte';
	import PythonPlayground from '#lib/components/PythonPlayground.svelte';
	import BeatMaker from '#lib/components/BeatMaker.svelte';
	import SongForge from '#lib/components/SongForge.svelte';
	import SoundMaker from '#lib/components/SoundMaker.svelte';
	import SoundSubmit from '#lib/components/SoundSubmit.svelte';
	import WebPagePlayground from '#lib/components/WebPagePlayground.svelte';
	import ToolButton from '#lib/components/ToolButton.svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { parseAvatarData } from '#lib/avatars.ts';
	import { CREDIT_CHOICES } from '#lib/credit.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { kindLabel, LICENSES, licenseInfo, TITLE_MAX } from '#lib/projects.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();
	let project = $derived(data.project);
	let license = $derived(licenseInfo(project.license));
	// Tools that need the whole screen get a one line heading and the full width
	let compact = $derived(
		Boolean(data.pixel || data.webPage || data.python || data.sound || data.beat || data.song)
	);
	// What "use my default" means for this owner, in words (their default, or "A ninja" if unknown)
	let defaultCreditLabel = $derived(
		CREDIT_CHOICES.find((choice) => choice.id === data.creditDefault)?.label ??
			CREDIT_CHOICES[0].label
	);

	// The box above the list of members filters it as you type. Members already shared with are left out.
	let search = $state('');
	let choices = $derived(
		data.members
			.filter((member) => !project.sharedWith.some((entry) => entry.id === member.id))
			.filter((member) => member.nickname.toLowerCase().includes(search.trim().toLowerCase()))
			.slice(0, 20)
	);

	// The title bar of a pixel art project: click the title or the licence to change it
	let renaming = $state(false);
	let relicensing = $state(false);
	let titleInput = $state<HTMLInputElement>();
	// The Share icon on a project card comes here with `?share`, to open the panel at once
	let shareOpen = $state(page.url.searchParams.has('share'));
	let deleteOpen = $state(false);
	// Panels slide in unless the member asked for stillness (Account page, Motion)
	let panelMotion = $derived(motion.allowed('screens') ? '' : 'animate-none! transition-none!');

	async function startRename(): Promise<void> {
		renaming = true;
		await tick();
		titleInput?.select();
	}

	const buttonClass =
		'rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted-foreground/50 px-4 py-2 font-semibold hover:border-primary';
	const inputClass = 'w-full rounded border border-muted-foreground/50 bg-background px-3 py-2';
</script>

<svelte:head>
	<title>{project.title} | CarrickDojo Club</title>
</svelte:head>

{#snippet members()}
	{#if project.sharedWith.length === 0}
		<p class="mb-3">Not shared with anyone one by one.</p>
	{:else}
		<ul class="mb-3 space-y-2">
			{#each project.sharedWith as member (member.id)}
				<li class="flex items-center justify-between gap-3">
					<span class="font-semibold">{member.nickname}</span>
					<form method="POST" action="?/unshare">
						<input type="hidden" name="member" value={member.id} />
						<button type="submit" class={quietButtonClass}>Stop sharing</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}

	<label for="search" class="mb-1 block font-semibold">Add a member</label>
	<input
		id="search"
		type="search"
		bind:value={search}
		placeholder="Type a nickname"
		class="{inputClass} mb-2"
	/>
	{#if form?.shareError}
		<p role="alert" class="mb-2 font-semibold text-destructive">{form.shareError}</p>
	{/if}
	{#if choices.length === 0}
		<p>Nobody to add.</p>
	{:else}
		<ul class="grid gap-2 sm:grid-cols-2">
			{#each choices as member (member.id)}
				<li>
					<form method="POST" action="?/share">
						<input type="hidden" name="member" value={member.id} />
						<button
							type="submit"
							class="flex w-full items-center gap-3 rounded border border-muted-foreground/30 p-2 text-left hover:border-primary"
						>
							<Avatar avatar={member.avatar} class="size-10" />
							<span class="font-semibold">{member.nickname}</span>
						</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet creditField()}
	<div class="space-y-1">
		<label for="credit" class="block font-semibold">Credit</label>
		<select id="credit" name="credit" class={inputClass}>
			<option value="default" selected={project.credit === 'default'}>
				Use my choice on Account ({defaultCreditLabel})
			</option>
			{#each CREDIT_CHOICES as option (option.id)}
				<option value={option.id} selected={option.id === project.credit}>{option.label}</option>
			{/each}
		</select>
		<p class="text-sm text-muted-foreground">
			How your name is shown if this is shared in the club's sound library. Your nickname only,
			never your real name.
		</p>
	</div>
{/snippet}

<Page padded={!compact} class={compact ? 'space-y-4 p-3' : 'space-y-8'}>
	{#if !compact}
		<p><a href={resolve('/(member)/projects')} class="underline">All projects</a></p>
	{/if}

	<header class={compact ? 'flex flex-wrap items-center gap-x-4 gap-y-1' : 'space-y-1'}>
		{#if compact}
			<a href={resolve('/(member)/projects')} class="underline">All projects</a>
		{/if}
		{#if compact && project.access === 'owner'}
			<!-- Click the title to rename it -->
			{#if renaming}
				<form
					method="POST"
					action="?/rename"
					class="flex items-center gap-1"
					use:enhance={() =>
						async ({ result, update }) => {
							await update({ reset: false });
							if (result.type === 'success') renaming = false;
						}}
				>
					<input
						bind:this={titleInput}
						name="title"
						required
						maxlength={TITLE_MAX}
						value={project.title}
						aria-label="Title"
						class="rounded border border-primary bg-background px-2 py-1 text-xl font-bold"
						onkeydown={(event) => {
							if (event.key === 'Escape') renaming = false;
						}}
					/>
					<button
						type="submit"
						class="rounded p-1.5 transition-colors hover:bg-primary/20"
						aria-label="Save the title"
					>
						<SetIcon name="check" class="size-5" />
					</button>
					<button
						type="button"
						class="rounded p-1.5 transition-colors hover:bg-primary/20"
						aria-label="Cancel"
						onclick={() => (renaming = false)}
					>
						<SetIcon name="x" class="size-5" />
					</button>
				</form>
			{:else}
				<h1 class="text-xl font-bold">
					<button
						type="button"
						class="group flex items-center gap-1.5 rounded px-1 transition-colors hover:bg-primary/10"
						onclick={startRename}
						aria-label="Change the title: {project.title}"
					>
						{project.title}
						<SetIcon
							name="pencil"
							class="size-4 opacity-40 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
						/>
					</button>
				</h1>
			{/if}
			{#if form?.renameError}
				<p role="alert" class="font-semibold text-destructive">{form.renameError}</p>
			{/if}
		{:else}
			<h1 class="font-bold {compact ? 'text-xl' : 'text-3xl'}">{project.title}</h1>
		{/if}
		<p class="flex items-center gap-2 text-muted-foreground">
			{kindLabel(project.kind)}
			{#if project.access !== 'owner'}
				by <Avatar avatar={project.owner.avatar} class="size-6" />
				{project.owner.nickname}
			{/if}
		</p>
		<div class="flex items-center gap-1 text-sm text-muted-foreground">
			{#if compact && project.access === 'owner' && !project.licenseLocked}
				<!-- Click the licence to change it -->
				{#if relicensing}
					<form
						method="POST"
						action="?/relicense"
						class="flex items-center gap-1"
						use:enhance={() =>
							async ({ result, update }) => {
								await update({ reset: false });
								if (result.type === 'success') relicensing = false;
							}}
					>
						<label for="license-quick">Licence:</label>
						<select
							id="license-quick"
							name="license"
							class="rounded border border-primary bg-background px-2 py-1 text-foreground"
							onchange={(event) => event.currentTarget.form?.requestSubmit()}
							onkeydown={(event) => {
								if (event.key === 'Escape') relicensing = false;
							}}
						>
							{#each LICENSES as option (option.id)}
								<option value={option.id} selected={option.id === project.license}>
									{option.label}
								</option>
							{/each}
						</select>
						<button
							type="button"
							class="rounded p-1 transition-colors hover:bg-primary/20"
							aria-label="Cancel"
							onclick={() => (relicensing = false)}
						>
							<SetIcon name="x" class="size-4" />
						</button>
					</form>
				{:else}
					<button
						type="button"
						class="group flex items-center gap-1 rounded px-1 transition-colors hover:bg-primary/10"
						onclick={() => (relicensing = true)}
						aria-label="Change the licence: {license.label}"
					>
						Licence: {license.label}
						<SetIcon
							name="pencil"
							class="size-3.5 opacity-40 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
						/>
					</button>
				{/if}
				{#if form?.licenseError}
					<span role="alert" class="font-semibold text-destructive">{form.licenseError}</span>
				{/if}
			{:else}
				Licence:
				{#if license.url}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href={license.url} rel="noopener noreferrer" class="underline">{license.label}</a>
				{:else}
					{license.label}
				{/if}
			{/if}
		</div>
		{#if compact && project.access === 'owner'}
			<!-- Share and Delete open panels from the side -->
			<span class="ml-auto flex items-center gap-1">
				<Tooltip.Provider delayDuration={400}>
					<ToolButton
						label="Share"
						help="Share: choose who can see this project."
						side="bottom"
						onclick={() => (shareOpen = true)}
					>
						<SetIcon name="share-2" class="size-5" />
					</ToolButton>
					<ToolButton
						label="Delete"
						help="Delete this project."
						side="bottom"
						onclick={() => (deleteOpen = true)}
					>
						<SetIcon name="trash-2" class="size-5 text-destructive" />
					</ToolButton>
				</Tooltip.Provider>
			</span>
		{/if}
		{#if project.basedOn}
			<p class="text-sm text-muted-foreground">Based on a project by {project.basedOn}.</p>
		{/if}
		{#if project.access === 'staff'}
			<p class="text-sm font-semibold">You can see this because of your role. Read only.</p>
		{/if}
	</header>

	{#if data.webPage}
		<WebPagePlayground
			initial={data.webPage}
			readonly={project.access !== 'owner'}
			libraryImages={data.libraryImages}
			libraryCategories={data.libraryCategories}
			librarySounds={data.librarySounds}
		/>
	{:else if data.python}
		<PythonPlayground initial={data.python} readonly={project.access !== 'owner'} />
	{:else if data.sound}
		<SoundMaker initial={data.sound} readonly={project.access !== 'owner'} title={project.title} />
		{#if project.access === 'owner' && data.soundCredit}
			<SoundSubmit
				submission={data.soundSubmission}
				credit={data.soundCredit}
				message={form?.soundError}
			/>
		{/if}
	{:else if data.beat}
		<BeatMaker initial={data.beat} readonly={project.access !== 'owner'} title={project.title} />
	{:else if data.song}
		<SongForge initial={data.song} readonly={project.access !== 'owner'} title={project.title} />
	{:else if data.pixel}
		<PixelEditor
			initial={data.pixel}
			readonly={project.access !== 'owner'}
			title={project.title}
			canAvatar={project.access === 'owner' && Boolean(parseAvatarData(data.pixel))}
		/>
	{:else}
		<section class="rounded border border-muted-foreground/30 p-5">
			<p>The editor for this kind of project is coming soon.</p>
		</section>
	{/if}

	{#if project.access === 'shared' && project.allowClone}
		<section>
			<form method="POST" action="?/clone">
				<button type="submit" class={buttonClass}>Make my own copy</button>
			</form>
			{#if form?.cloneError}
				<p role="alert" class="mt-2 font-semibold text-destructive">{form.cloneError}</p>
			{/if}
		</section>
	{/if}

	{#if project.access === 'owner' && !compact}
		<section>
			<h2 class="mb-2 text-xl font-bold">Settings</h2>
			<form method="POST" action="?/settings" class="space-y-3">
				<div class="space-y-1">
					<label for="title" class="block font-semibold">Title</label>
					<input
						id="title"
						name="title"
						required
						maxlength={TITLE_MAX}
						value={project.title}
						class={inputClass}
					/>
				</div>
				<div class="space-y-1">
					<label for="license" class="block font-semibold">Licence</label>
					{#if project.licenseLocked}
						<p>
							{license.label}. A copy keeps the licence of the project it was made from.
						</p>
					{:else}
						<select id="license" name="license" class={inputClass}>
							{#each LICENSES as option (option.id)}
								<option value={option.id} selected={option.id === project.license}>
									{option.label}
								</option>
							{/each}
						</select>
						<p class="text-sm text-muted-foreground">
							The licence says what other people may do with your work. It is your choice.
						</p>
					{/if}
				</div>
				{@render creditField()}
				<label class="flex items-center gap-2">
					<input type="checkbox" name="sharedAll" checked={project.sharedAll} />
					Share with all members
				</label>
				<label class="flex items-center gap-2">
					<input type="checkbox" name="allowClone" checked={project.allowClone} />
					Let people who can see it make their own copy
				</label>
				{#if form?.settingsError}
					<p role="alert" class="font-semibold text-destructive">{form.settingsError}</p>
				{/if}
				{#if form?.settingsSaved}
					<p role="status" class="font-semibold">Saved.</p>
				{/if}
				<button type="submit" class={buttonClass}>Save</button>
			</form>
			<p class="mt-2 text-sm text-muted-foreground">
				Only people with a club account can ever see a project, and only if you share it. Nobody
				else can change it.
			</p>
		</section>

		<section id="share">
			<h2 class="mb-2 text-xl font-bold">Share with certain members</h2>
			{@render members()}
		</section>

		<section class="rounded border-2 border-destructive p-5">
			<h2 class="mb-2 text-xl font-bold text-destructive">Delete this project</h2>
			<p class="mb-3">
				This deletes the project for good. Copies other members made of it stay with them.
			</p>
			<form method="POST" action="?/delete">
				<button
					type="submit"
					class="rounded bg-red-600 px-5 py-2 font-semibold text-white hover:opacity-90"
				>
					Delete it
				</button>
			</form>
		</section>
	{/if}
</Page>

{#if compact && project.access === 'owner'}
	<!-- Share panel -->
	<Sheet.Root bind:open={shareOpen}>
		<Sheet.Content side="right" class="gap-0 overflow-y-auto p-5 {panelMotion}">
			<Sheet.Header class="p-0 pb-4">
				<Sheet.Title class="text-xl font-bold">Share</Sheet.Title>
				<Sheet.Description>
					Only people with a club account can ever see a project, and only if you share it. Nobody
					else can change it.
				</Sheet.Description>
			</Sheet.Header>
			<div class="space-y-6">
				<form method="POST" action="?/settings" use:enhance class="space-y-3">
					<input type="hidden" name="title" value={project.title} />
					<input type="hidden" name="license" value={project.license} />
					{@render creditField()}
					<label class="flex items-center gap-2">
						<input type="checkbox" name="sharedAll" checked={project.sharedAll} />
						Share with all members
					</label>
					<label class="flex items-center gap-2">
						<input type="checkbox" name="allowClone" checked={project.allowClone} />
						Let people who can see it make their own copy
					</label>
					{#if form?.settingsError}
						<p role="alert" class="font-semibold text-destructive">{form.settingsError}</p>
					{/if}
					{#if form?.settingsSaved}
						<p role="status" class="font-semibold">Saved.</p>
					{/if}
					<button type="submit" class={buttonClass}>Save</button>
				</form>
				<div>
					<h3 class="mb-2 text-lg font-bold">Share with certain members</h3>
					{@render members()}
				</div>
			</div>
		</Sheet.Content>
	</Sheet.Root>

	<!-- Delete panel -->
	<Sheet.Root bind:open={deleteOpen}>
		<Sheet.Content side="right" class="gap-0 p-5 {panelMotion}">
			<Sheet.Header class="p-0 pb-4">
				<Sheet.Title class="text-xl font-bold text-destructive">Delete this project</Sheet.Title>
				<Sheet.Description>
					This deletes the project for good. Copies other members made of it stay with them.
				</Sheet.Description>
			</Sheet.Header>
			<form method="POST" action="?/delete" class="flex gap-2">
				<button
					type="submit"
					class="rounded bg-red-600 px-5 py-2 font-semibold text-white hover:opacity-90"
				>
					Yes, delete it
				</button>
				<button type="button" class={quietButtonClass} onclick={() => (deleteOpen = false)}>
					Keep it
				</button>
			</form>
		</Sheet.Content>
	</Sheet.Root>
{/if}
