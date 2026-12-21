<script lang="ts">
	// Your projects, and the ones other members have shared with you. A new project starts from a card
	// for each kind; each of your projects is a card with its picture, its status, and icons to share,
	// hand in or delete it.
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import FilmIcon from '@lucide/svelte/icons/film';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import PuzzleIcon from '@lucide/svelte/icons/puzzle';
	import SearchIcon from '@lucide/svelte/icons/search';
	import SendIcon from '@lucide/svelte/icons/send';
	import ShareIcon from '@lucide/svelte/icons/share-2';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import Avatar from '#lib/components/Avatar.svelte';
	import ProjectThumb from '#lib/components/ProjectThumb.svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { ACHIEVEMENTS } from '#lib/achievements.ts';
	import { BELTS } from '#lib/belts.ts';
	import { EXAMPLES } from '#lib/snippets.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { PIXEL_SIZES } from '#lib/pixel.ts';
	import {
		KIND_CARDS,
		kindLabel,
		licenseInfo,
		TITLE_MAX,
		type ProjectKind
	} from '#lib/projects.ts';
	import { NOTE_MAX, statusLabel, SUBMIT_ACHIEVEMENTS, TARGETS } from '#lib/submissions.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	const icons = {
		globe: GlobeIcon,
		palette: PaletteIcon,
		film: FilmIcon,
		terminal: TerminalIcon,
		puzzle: PuzzleIcon
	};
	const inputClass = 'w-full rounded border border-muted/50 bg-bg px-3 py-2';
	const buttonClass = 'rounded bg-accent px-5 py-2 font-semibold text-bg hover:opacity-90';
	const quietButtonClass =
		'rounded border border-muted/50 px-4 py-2 font-semibold hover:border-accent';
	const iconButtonClass =
		'inline-flex size-9 items-center justify-center rounded border border-muted/40 hover:border-accent';
	let panelMotion = $derived(motion.allowed('screens') ? '' : 'animate-none! transition-none!');

	// ---- new project ----
	let newKind = $state<ProjectKind | undefined>(
		KIND_CARDS.find((card) => card.id === form?.kind)?.id
	);
	// The sidebar's Pixel art and Web page entries open this page with the panel already open
	// (`?new=pixel` or `?new=html`)
	$effect(() => {
		const asked = page.url.searchParams.get('new');
		if (asked === 'pixel' || asked === 'html') newKind = asked;
	});
	let newOpen = $derived(newKind !== undefined);

	// Closing the panel also takes `?new=...` out of the address, so the same sidebar entry works again
	function closeNew() {
		newKind = undefined;
		if (page.url.searchParams.has('new')) {
			void goto(resolve('/(member)/projects'), { replace: true, reset: false });
		}
	}
	let newCard = $derived(KIND_CARDS.find((card) => card.id === newKind));

	// ---- my projects: search and filter ----
	let search = $state('');
	let only = $state<string>('all');
	let shown = $derived(
		data.own.filter(
			(project) =>
				(only === 'all' || project.kind === only) &&
				project.title.toLowerCase().includes(search.trim().toLowerCase())
		)
	);
	let kindsInUse = $derived([...new Set(data.own.map((project) => project.kind))]);

	// The words for where a project stands: its newest handing in, else who can see it
	function status(projectId: string): { text: string; tone: string } {
		const mine = data.submissions.filter((entry) => entry.projectId === projectId);
		const waiting = mine.find((entry) => entry.status === 'pending');
		const latest = waiting ?? mine[0];
		if (latest) {
			const tone =
				latest.status === 'changes'
					? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
					: latest.status === 'pending'
						? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
						: 'bg-green-600/20 text-green-700 dark:text-green-300';
			return { text: statusLabel(latest.status, latest.target), tone };
		}
		return { text: '', tone: '' };
	}
	const sharing = (project: { sharedAll: boolean; sharedCount: number }) =>
		project.sharedAll
			? 'Shared with everyone'
			: project.sharedCount > 0
				? `Shared with ${project.sharedCount}`
				: 'Private';

	// ---- handing in ----
	let submitting = $state<string | undefined>();
	let submitTarget = $state('presentation');
	let submitProject = $derived(data.own.find((project) => project.id === submitting));
	let deleting = $state<string | undefined>();
	$effect(() => {
		if (form?.submitted) submitting = undefined;
	});
</script>

<svelte:head>
	<title>Projects | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-8">
	<h1 class="text-3xl font-bold">Projects</h1>

	<section aria-labelledby="new-heading">
		<h2 id="new-heading" class="mb-3 text-xl font-bold">New project</h2>
		<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
			{#each KIND_CARDS as card (card.id)}
				{@const Icon = icons[card.icon]}
				<li>
					<button
						type="button"
						disabled={!card.ready}
						onclick={() => (newKind = card.id)}
						class="flex h-full w-full flex-col items-start gap-2 rounded border border-muted/30 p-4 text-left enabled:hover:border-accent disabled:opacity-50"
					>
						<Icon class="size-8 text-accent" aria-hidden="true" />
						<span class="font-bold">{card.label}</span>
						<span class="text-sm text-muted">{card.blurb}</span>
						{#if !card.ready}
							<span class="text-xs font-semibold text-muted">Coming soon</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
		{#if form?.createError && !newOpen}
			<p role="alert" class="mt-2 font-semibold text-red-600">{form.createError}</p>
		{/if}
	</section>

	<section aria-labelledby="mine-heading">
		<div class="mb-3 flex flex-wrap items-center justify-between gap-3">
			<h2 id="mine-heading" class="text-xl font-bold">
				My projects ({data.own.length} of {data.max})
			</h2>
			{#if data.own.length > 3}
				<div class="flex flex-wrap items-center gap-2">
					<label class="relative">
						<span class="sr-only">Search my projects</span>
						<SearchIcon class="absolute top-2.5 left-2 size-4 text-muted" aria-hidden="true" />
						<input
							type="search"
							bind:value={search}
							placeholder="Search"
							class="{inputClass} w-44 pl-8"
						/>
					</label>
					{#if kindsInUse.length > 1}
						<label>
							<span class="sr-only">Show</span>
							<select bind:value={only} class={inputClass}>
								<option value="all">All kinds</option>
								{#each kindsInUse as kind (kind)}
									<option value={kind}>{kindLabel(kind)}</option>
								{/each}
							</select>
						</label>
					{/if}
				</div>
			{/if}
		</div>

		{#if data.own.length === 0}
			<p>You have no projects yet. Pick a card above to start one.</p>
		{:else if shown.length === 0}
			<p>No projects match.</p>
		{:else}
			<ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each shown as project (project.id)}
					{@const state = status(project.id)}
					<li class="flex flex-col overflow-hidden rounded border border-muted/30">
						<a
							href={resolve('/(member)/projects/[id]', { id: project.id })}
							aria-label="Open {project.title}"
							class="block hover:opacity-90"
						>
							<ProjectThumb thumbnail={project.thumbnail} kind={project.kind} />
						</a>
						<div class="flex flex-1 flex-col gap-1 p-3">
							<a
								href={resolve('/(member)/projects/[id]', { id: project.id })}
								class="truncate font-bold hover:text-accent"
							>
								{project.title}
							</a>
							<p class="text-sm text-muted">
								{kindLabel(project.kind)} · {licenseInfo(project.license).label}
							</p>
							<p class="text-xs text-muted">
								Changed {new Date(project.updatedAt).toLocaleDateString('en-IE')}
							</p>
							<div class="flex flex-wrap gap-1.5 pt-1 text-xs font-semibold">
								<span class="rounded bg-muted/20 px-2 py-0.5">{sharing(project)}</span>
								{#if state.text}
									<span class="rounded px-2 py-0.5 {state.tone}">{state.text}</span>
								{/if}
							</div>
							<div class="mt-auto flex items-center gap-2 pt-3">
								<a
									href="{resolve('/(member)/projects/[id]', { id: project.id })}?share#share"
									class={iconButtonClass}
									aria-label="Share {project.title}"
									title="Share"
								>
									<ShareIcon class="size-4" aria-hidden="true" />
								</a>
								<button
									type="button"
									class={iconButtonClass}
									aria-label="Hand in {project.title}"
									title="Hand in"
									onclick={() => (submitting = project.id)}
								>
									<SendIcon class="size-4" aria-hidden="true" />
								</button>
								{#if deleting === project.id}
									<form
										method="POST"
										action="?/remove"
										use:enhance
										class="ml-auto flex items-center gap-2"
									>
										<input type="hidden" name="id" value={project.id} />
										<span class="text-sm font-semibold">Delete?</span>
										<button
											class="{iconButtonClass} border-red-600 text-red-600"
											aria-label="Yes, delete {project.title}"
										>
											Yes
										</button>
										<button
											type="button"
											class={iconButtonClass}
											onclick={() => (deleting = undefined)}
										>
											No
										</button>
									</form>
								{:else}
									<button
										type="button"
										class="{iconButtonClass} ml-auto"
										aria-label="Delete {project.title}"
										title="Delete"
										onclick={() => (deleting = project.id)}
									>
										<Trash2Icon class="size-4" aria-hidden="true" />
									</button>
								{/if}
							</div>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	{#if data.submissions.length > 0}
		<section aria-labelledby="handed-heading">
			<h2 id="handed-heading" class="mb-2 text-xl font-bold">Handed in</h2>
			<ul class="space-y-2">
				{#each data.submissions as entry (entry.id)}
					<li
						class="flex flex-wrap items-center justify-between gap-2 rounded border border-muted/30 p-3"
					>
						<span>
							<span class="block font-semibold">{entry.title}</span>
							<span class="block text-sm text-muted">
								For {entry.target === 'presentation'
									? 'presenting'
									: entry.target === 'belt'
										? `the ${BELTS.find((belt) => belt.id === entry.targetId)?.label ?? ''} belt`
										: (ACHIEVEMENTS.find((a) => a.id === entry.targetId)?.title ??
											'an achievement')}
								· {statusLabel(entry.status, entry.target)}
							</span>
							{#if entry.decisionNote}
								<span class="block text-sm">Mentor says: {entry.decisionNote}</span>
							{/if}
						</span>
						{#if entry.status === 'pending' || entry.status === 'changes'}
							<form method="POST" action="?/withdraw" use:enhance>
								<input type="hidden" name="submission" value={entry.id} />
								<button class={quietButtonClass}>Take it back</button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section aria-labelledby="shared-heading">
		<h2 id="shared-heading" class="mb-3 text-xl font-bold">Shared with me</h2>
		{#if data.shared.length === 0}
			<p>Nothing has been shared with you yet.</p>
		{:else}
			<ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.shared as project (project.id)}
					<li class="overflow-hidden rounded border border-muted/30 hover:border-accent">
						<a href={resolve('/(member)/projects/[id]', { id: project.id })} class="block">
							<ProjectThumb thumbnail={project.thumbnail} kind={project.kind} />
							<span class="flex items-center gap-3 p-3">
								{#if project.owner}
									<Avatar avatar={project.owner.avatar} class="size-10" />
								{/if}
								<span class="min-w-0">
									<span class="block truncate font-semibold">{project.title}</span>
									<span class="block text-sm text-muted">
										{kindLabel(project.kind)} by {project.owner?.nickname}
									</span>
								</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</Page>

<!-- New project: just a title (it can be left empty) and, for pixel art, the size -->
<Sheet.Root open={newOpen} onOpenChange={(open) => !open && closeNew()}>
	<Sheet.Content side="right" class="gap-0 overflow-y-auto p-5 {panelMotion}">
		<Sheet.Header class="p-0 pb-4">
			<Sheet.Title class="text-xl font-bold">New {newCard?.label.toLowerCase()}</Sheet.Title>
			<Sheet.Description>{newCard?.blurb}</Sheet.Description>
		</Sheet.Header>
		<form method="POST" action="?/create" class="space-y-3">
			<input type="hidden" name="kind" value={newKind ?? ''} />
			{#if newKind === 'pixel'}
				<div class="space-y-1">
					<label for="size" class="block font-semibold">How big?</label>
					<select id="size" name="size" class={inputClass}>
						{#each PIXEL_SIZES as size (size)}
							<option value={size} selected={size === 64}>{size} × {size} pixels</option>
						{/each}
					</select>
				</div>
			{/if}
			{#if newKind === 'html'}
				<div class="space-y-1">
					<label for="example" class="block font-semibold">Start from</label>
					<select id="example" name="example" class={inputClass}>
						<option value="">The starter page (a button that says hello)</option>
						{#each EXAMPLES as example (example.id)}
							<option value={example.id}>{example.title}: {example.description}</option>
						{/each}
					</select>
					<p class="text-sm text-muted">You can add more pieces later with Insert.</p>
				</div>
			{/if}
			<div class="space-y-1">
				<label for="title" class="block font-semibold">Title</label>
				<input
					id="title"
					name="title"
					maxlength={TITLE_MAX}
					value={form?.title ?? ''}
					placeholder="My {newCard?.label.toLowerCase()}"
					class={inputClass}
				/>
				<p class="text-sm text-muted">You can leave this empty and change it later.</p>
			</div>
			{#if form?.createError}
				<p role="alert" class="font-semibold text-red-600">{form.createError}</p>
			{/if}
			<button type="submit" class={buttonClass}>Make it</button>
		</form>
	</Sheet.Content>
</Sheet.Root>

<!-- Handing in: what is it for, and an optional note for the mentor -->
<Sheet.Root
	open={submitting !== undefined}
	onOpenChange={(open) => !open && (submitting = undefined)}
>
	<Sheet.Content side="right" class="gap-0 overflow-y-auto p-5 {panelMotion}">
		<Sheet.Header class="p-0 pb-4">
			<Sheet.Title class="text-xl font-bold">Hand in “{submitProject?.title}”</Sheet.Title>
			<Sheet.Description>
				A mentor looks at a copy of your project as it is now. Changing it later does not change
				what they see.
			</Sheet.Description>
		</Sheet.Header>
		<form method="POST" action="?/submit" use:enhance class="space-y-3">
			<input type="hidden" name="id" value={submitting ?? ''} />
			<fieldset class="space-y-2">
				<legend class="font-semibold">What is it for?</legend>
				{#each TARGETS as target (target.id)}
					<label class="flex items-start gap-2">
						<input
							type="radio"
							name="target"
							value={target.id}
							bind:group={submitTarget}
							class="mt-1"
						/>
						<span>
							<span class="block font-semibold">{target.label}</span>
							<span class="block text-sm text-muted">{target.help}</span>
						</span>
					</label>
				{/each}
			</fieldset>
			{#if submitTarget === 'achievement'}
				<div class="space-y-1">
					<label for="achievement" class="block font-semibold">Which achievement?</label>
					<select id="achievement" name="achievement" class={inputClass}>
						{#each SUBMIT_ACHIEVEMENTS.filter((item) => !item.secret) as item (item.id)}
							<option value={item.id}>{item.title}</option>
						{/each}
					</select>
				</div>
			{:else if submitTarget === 'belt'}
				<div class="space-y-1">
					<label for="belt" class="block font-semibold">Which belt?</label>
					<select id="belt" name="belt" class={inputClass}>
						{#each BELTS as belt (belt.id)}
							<option value={belt.id}>{belt.label}</option>
						{/each}
					</select>
				</div>
			{/if}
			<div class="space-y-1">
				<label for="note" class="block font-semibold">A note for the mentor (optional)</label>
				<textarea id="note" name="note" rows="3" maxlength={NOTE_MAX} class={inputClass}></textarea>
			</div>
			{#if form?.submitError && form.id === submitting}
				<p role="alert" class="font-semibold text-red-600">{form.submitError}</p>
			{/if}
			<button type="submit" class={buttonClass}>Hand it in</button>
		</form>
	</Sheet.Content>
</Sheet.Root>
