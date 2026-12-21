<script lang="ts">
	import SetIcon from '#lib/components/SetIcon.svelte';
	import type { IconName } from '#lib/icons/lucide.ts';
	// The review screen for one page, in two panes that fit the screen. On the left, the reviewer
	// reads the page itself, what changed since the last review, and the page's history. On the
	// right, they choose an outcome and save it. On a phone the two panes become two tabs. The
	// page text comes from GitHub and arrives a moment after the screen (see +page.server.ts), so
	// the left pane shows a placeholder until it is there. Colours come from the theme.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const outcomes = [
		{ id: 'ok', label: 'Approve', hint: 'It is right and I changed nothing.', icon: 'check' },
		{
			id: 'updated',
			label: 'Approve, after I fixed it',
			hint: 'I corrected it, and it is right now.',
			icon: 'pencil'
		},
		{
			id: 'needs-work',
			label: 'Needs work',
			hint: 'Not approved. Say what to fix.',
			icon: 'file-warning'
		}
	] as const;
	const outcomeWords = {
		ok: 'Approved',
		updated: 'Approved after fixes',
		'needs-work': 'Needs work'
	};

	// The address of a published page, which depends on the area it is in (as on the docs health page)
	const link = (item: { area: string; slug: string; name: string }) => {
		if (item.area === 'team') return resolve('/(public)/team/[...slug]', { slug: item.name });
		if (item.area === 'learn') return resolve('/(public)/learn/[...slug]', { slug: item.name });
		if (item.area === 'courses') return resolve('/(public)/courses/[slug]', { slug: item.name });
		if (item.area === 'safeguarding') {
			return resolve('/(public)/safeguarding/[slug]', { slug: item.name });
		}
		if (item.area === 'charter') return resolve('/(public)/charter');
		if (item.area === 'privacy') return resolve('/(public)/privacy');
		if (item.area === 'about') return resolve('/(public)/about');
		return resolve('/(public)');
	};

	const day = (date: Date) => new Date(date).toISOString().slice(0, 10);

	// Which pane shows on a phone, and which tab shows on the left
	let pane = $state<'document' | 'review'>('document');
	type TabId = 'page' | 'edit' | 'changes' | 'details' | 'history' | 'publish';
	const allTabs: { id: TabId; label: string; icon: IconName }[] = [
		{ id: 'page', label: 'Page', icon: 'file-text' },
		{ id: 'edit', label: 'Edit', icon: 'pencil' },
		{ id: 'changes', label: 'Changes', icon: 'git-compare' },
		{ id: 'details', label: 'Details', icon: 'list' },
		{ id: 'history', label: 'History', icon: 'file-clock' },
		{ id: 'publish', label: 'Publish', icon: 'send' }
	];
	// The Edit tab is for those who may review the page, and the Publish tab for the webmaster
	const shown = (item: { id: TabId }) =>
		(item.id !== 'edit' || data.mayReview) && (item.id !== 'publish' || data.canPublish);
	const tabs = $derived(allTabs.filter(shown));
	// The address can open a tab, such as ?tab=publish (the Publish screen links to it that way)
	let tab = $state<TabId>(
		allTabs.find((item) => item.id === page.url.searchParams.get('tab') && shown(item))?.id ??
			'page'
	);

	// What the reviewer has chosen so far, and the note they are typing
	// svelte-ignore state_referenced_locally
	let outcome = $state<string>(form?.outcome ?? '');
	// svelte-ignore state_referenced_locally
	let note = $state(form?.note ?? '');

	const tabClass =
		'flex items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-sm font-semibold transition-colors duration-150 hover:text-primary aria-selected:border-primary aria-selected:text-primary focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary motion-reduce:transition-none';
	const linkClass =
		'flex items-center gap-1.5 font-semibold text-primary underline underline-offset-4';
</script>

<svelte:head>
	<title>Review: {data.title} | CarrickDojo Club</title>
</svelte:head>

<div class="flex min-h-0 flex-1 flex-col">
	<header
		class="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-muted-foreground/30 px-4 py-3"
	>
		<a href={resolve('/(member)/review')} class="{linkClass} text-sm">
			<SetIcon name="arrow-left" class="size-4" /> Review queue
		</a>
		<h1 class="text-xl font-bold sm:text-2xl">{data.title}</h1>
		<span class="flex flex-wrap gap-1.5 text-xs">
			{#if !data.published}
				<span
					class="flex items-center gap-1 rounded-full border border-muted-foreground/40 px-2 py-0.5"
				>
					<SetIcon name="eye-off" class="size-3" /> Not published
				</span>
			{/if}
			<span
				class="flex items-center gap-1 rounded-full border border-muted-foreground/40 px-2 py-0.5"
			>
				{#if data.approver === 'mentor'}
					<SetIcon name="users" class="size-3" /> Mentor approves
				{:else if data.approver === 'translator'}
					<SetIcon name="languages" class="size-3" /> Translator approves
				{:else}
					<SetIcon name="shield-check" class="size-3" /> Safeguarding Officer approves
				{/if}
			</span>
		</span>
	</header>

	<!-- On a phone: choose between the page and the review form -->
	<div class="flex border-b border-muted-foreground/30 lg:hidden" role="tablist" aria-label="Show">
		<button
			type="button"
			role="tab"
			class="{tabClass} flex-1 justify-center"
			aria-selected={pane === 'document'}
			onclick={() => (pane = 'document')}
		>
			<SetIcon name="file-text" class="size-4" /> Document
		</button>
		<button
			type="button"
			role="tab"
			class="{tabClass} flex-1 justify-center"
			aria-selected={pane === 'review'}
			onclick={() => (pane = 'review')}
		>
			<SetIcon name="clipboard-check" class="size-4" /> Your review
		</button>
	</div>

	<div class="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_22rem]">
		<!-- The page -->
		<section
			class="min-h-0 flex-col {pane === 'document' ? 'flex' : 'hidden'} lg:flex"
			aria-label="The page"
		>
			<div class="flex border-b border-muted-foreground/30" role="tablist" aria-label="Page views">
				{#each tabs as item (item.id)}
					<button
						type="button"
						role="tab"
						class={tabClass}
						aria-selected={tab === item.id}
						onclick={() => (tab = item.id)}
					>
						<SetIcon name={item.icon} class="size-4" />
						{item.label}
					</button>
				{/each}
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6" role="tabpanel">
				{#if tab === 'history'}
					<div class="fade space-y-4">
						<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
							{#if data.published}
								<li>
									<a href={link(data)} class={linkClass}>
										<SetIcon name="external-link" class="size-4" /> The page on this site
									</a>
								</li>
							{/if}
							{#if data.source}
								<li>
									<a href={data.source} rel="external noreferrer" class={linkClass}>
										<SetIcon name="external-link" class="size-4" /> The page on GitHub
									</a>
								</li>
								<li>
									<a href={data.history} rel="external noreferrer" class={linkClass}>
										<SetIcon name="external-link" class="size-4" /> Its history
									</a>
								</li>
							{/if}
						</ul>
						<h2 class="font-heading text-sm font-bold tracking-widest text-primary uppercase">
							Earlier reviews
						</h2>
						{#if data.reviews.length === 0}
							<p class="text-muted-foreground">None yet.</p>
						{:else}
							<ol class="space-y-3 border-l-2 border-muted-foreground/30 pl-4">
								{#each data.reviews.toReversed() as review, index (index)}
									<li class="relative text-sm">
										<span
											class="absolute top-1.5 -left-[1.4rem] size-2.5 rounded-full bg-primary"
											aria-hidden="true"
										></span>
										<span class="font-semibold">{outcomeWords[review.outcome]}</span>
										on {day(review.reviewedAt)}, as {review.role === 'mentor'
											? 'a mentor'
											: review.role === 'ninja'
												? 'a ninja'
												: review.role === 'translator'
													? 'a translator'
													: 'the Safeguarding Officer'}.
										{#if review.current === false}
											<span class="font-semibold">The page has been edited since.</span>
										{/if}
										{#if review.note}
											<br /><span class="text-muted-foreground">{review.note}</span>
										{/if}
									</li>
								{/each}
							</ol>
						{/if}
					</div>
				{:else if tab === 'publish' && data.publish}
					<div class="fade space-y-4">
						<p
							class="rounded-xl border border-muted-foreground/40 p-3 text-sm text-muted-foreground"
						>
							What publishing this page would change. This is only a preview. Pages are published
							together, in one batch, from the
							<a href={resolve('/(member)/publish')} class="font-semibold text-primary underline">
								Publish screen
							</a>.
						</p>
						{#await data.publish}
							<div class="space-y-3" aria-busy="true" aria-label="Working out the preview">
								{#each [60, 90, 75] as width, index (index)}
									<div
										class="h-4 animate-pulse rounded bg-muted-foreground/25"
										style:width="{width}%"
									></div>
								{/each}
							</div>
						{:then preview}
							{#if preview.problems.length > 0}
								<div role="alert" class="space-y-2 rounded-xl border-2 border-primary p-3">
									<p class="font-semibold text-primary">It can not be published yet:</p>
									<ul class="list-disc space-y-1 pl-5">
										{#each preview.problems as problem (problem)}
											<li>{problem}</li>
										{/each}
									</ul>
								</div>
							{:else}
								<p role="status" class="font-semibold text-primary">
									Ready: the checks pass for this text.
								</p>
							{/if}
							{#each preview.notes as note (note)}
								<p class="text-sm text-muted-foreground">{note}</p>
							{/each}
							{#if preview.fileChanges}
								<h2 class="font-heading text-sm font-bold tracking-widest text-primary uppercase">
									The page file
								</h2>
								<div
									class="overflow-x-auto rounded-xl border border-muted-foreground/30 font-mono text-sm"
								>
									{#each preview.fileChanges as line, index (index)}
										{#if line.kind === 'gap'}
											<p
												class="bg-muted-foreground/10 px-3 py-1 text-center text-xs text-muted-foreground"
											>
												{line.text}
											</p>
										{:else}
											<p
												class="flex gap-3 px-3 py-0.5 whitespace-pre-wrap {line.kind === 'added'
													? 'bg-green-600/15'
													: line.kind === 'removed'
														? 'bg-destructive/15'
														: ''}"
											>
												<span
													class="w-3 shrink-0 text-muted-foreground select-none"
													aria-hidden="true"
												>
													{line.kind === 'added' ? '+' : line.kind === 'removed' ? '−' : ' '}
												</span>
												<span>
													{#if line.kind === 'added'}<span class="sr-only">Added: </span>{/if}
													{#if line.kind === 'removed'}<span class="sr-only">Removed: </span>{/if}
													{line.text}
												</span>
											</p>
										{/if}
									{/each}
								</div>
							{/if}
							{#if preview.logLines}
								<h2 class="font-heading text-sm font-bold tracking-widest text-primary uppercase">
									Added to the review log
								</h2>
								<pre
									class="overflow-x-auto rounded-xl border border-muted-foreground/30 bg-green-600/15 p-3 font-mono text-sm">{preview.logLines.join(
										'\n'
									)}</pre>
							{/if}
						{/await}
					</div>
				{:else if tab === 'details'}
					<div class="fade space-y-6">
						<p
							class="rounded-xl border border-muted-foreground/40 p-3 text-sm text-muted-foreground"
						>
							Every setting in this page's front matter. This tab is read-only for now. "In the
							fingerprint" means that changing it sends the page back to review. "Who can change it"
							is the plan, and is not enforced yet.
							{#if data.draftSavedAt}
								The settings shown are those of the page as built, not of its draft.
							{/if}
						</p>
						{#each data.details as group, index (group.name)}
							<section aria-labelledby="details-{index}">
								<h2
									id="details-{index}"
									class="font-heading text-sm font-bold tracking-widest text-primary uppercase"
								>
									{group.name}
								</h2>
								<div class="mt-2 overflow-x-auto">
									<table class="w-full text-left text-sm">
										<thead>
											<tr class="border-b border-muted-foreground/30">
												<th scope="col" class="py-1 pr-4 font-semibold">Setting</th>
												<th scope="col" class="py-1 pr-4 font-semibold">Value</th>
												<th scope="col" class="py-1 pr-4 font-semibold">In the fingerprint</th>
												<th scope="col" class="py-1 font-semibold">Who can change it</th>
											</tr>
										</thead>
										<tbody>
											{#each group.rows as row (row.key)}
												<tr class="border-b border-muted-foreground/15 align-top">
													<th scope="row" class="py-1.5 pr-4 font-mono font-normal">{row.key}</th>
													<td
														class="py-1.5 pr-4 wrap-break-word {row.value === 'not set'
															? 'text-muted-foreground'
															: ''}"
													>
														{row.value}
													</td>
													<td class="py-1.5 pr-4">{row.fingerprint ? 'Yes' : 'No'}</td>
													<td class="py-1.5">{row.control}</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
							</section>
						{/each}
					</div>
				{:else}
					{#await data.document}
						<div class="space-y-3" aria-busy="true" aria-label="Loading the page">
							{#each [70, 95, 85, 40, 90, 80] as width, index (index)}
								<div
									class="h-4 animate-pulse rounded bg-muted-foreground/25"
									style:width="{width}%"
								></div>
							{/each}
						</div>
					{:then doc}
						{#if tab === 'edit'}
							<div class="fade space-y-4">
								<p
									class="rounded-xl border border-muted-foreground/40 p-3 text-sm text-muted-foreground"
								>
									Edit the text of the page (the part below its front matter). Saving keeps a
									private draft on the site, and nothing goes live. The page's links, callouts and
									diagrams are only fully checked when the page is built, so a draft can still fail
									those checks later.
									{#if data.draftSavedAt}
										This page has a draft, and it is the text below.
									{/if}
								</p>
								{#if form?.draftError}
									<p role="alert" class="text-sm font-semibold text-primary">{form.draftError}</p>
								{/if}
								{#if form?.draftSaved}
									<p role="status" class="text-sm font-semibold text-primary">
										Draft saved. The Page and Changes tabs now show it, and a review covers it.
									</p>
								{/if}
								{#if form?.draftDiscarded}
									<p role="status" class="text-sm font-semibold text-primary">Draft discarded.</p>
								{/if}
								{#if doc.body === undefined}
									<p>The page text could not be fetched just now, so it can not be edited here.</p>
								{:else}
									<form
										method="POST"
										action="?/saveDraft"
										class="space-y-3"
										use:enhance={() =>
											async ({ update }) => {
												await update({ reset: false });
											}}
									>
										<!-- The fingerprint of the text shown, so an edit can't overwrite a newer one -->
										<input type="hidden" name="basis" value={data.fingerprint ?? ''} />
										<label for="body" class="sr-only">Page text</label>
										<textarea
											id="body"
											name="body"
											rows="24"
											spellcheck="true"
											value={doc.body}
											class="w-full rounded-xl border border-muted-foreground/50 bg-background px-3 py-2 font-mono text-sm"
										></textarea>
										<button
											type="submit"
											class="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition duration-200 hover:-translate-y-0.5 hover:opacity-90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
										>
											<SetIcon name="check" class="size-5" /> Save draft
										</button>
									</form>
									{#if data.draftSavedAt}
										<form method="POST" action="?/discardDraft" use:enhance>
											<button type="submit" class={linkClass}>Discard the draft</button>
										</form>
									{/if}
								{/if}
							</div>
						{:else if tab === 'page'}
							<div class="fade">
								{#if doc.sourceNote}
									<p
										class="mb-4 rounded-xl border border-muted-foreground/40 p-3 text-sm text-muted-foreground"
									>
										{doc.sourceNote}
									</p>
								{/if}
								{#if doc.html}
									<!-- The text is escaped when it is turned into HTML (src/lib/review/markdown.ts) -->
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									<div class="doc prose max-w-none">{@html doc.html}</div>
								{:else if data.source}
									<a href={data.source} rel="external noreferrer" class={linkClass}>
										<SetIcon name="external-link" class="size-4" /> Read it on GitHub
									</a>
								{/if}
							</div>
						{:else if doc.diff}
							<div
								class="fade overflow-x-auto rounded-xl border border-muted-foreground/30 font-mono text-sm"
							>
								{#each doc.diff as line, index (index)}
									{#if line.kind === 'gap'}
										<p
											class="bg-muted-foreground/10 px-3 py-1 text-center text-xs text-muted-foreground"
										>
											{line.text}
										</p>
									{:else}
										<p
											class="flex gap-3 px-3 py-0.5 whitespace-pre-wrap {line.kind === 'added'
												? 'bg-green-600/15'
												: line.kind === 'removed'
													? 'bg-destructive/15'
													: ''}"
										>
											<span
												class="w-3 shrink-0 text-muted-foreground select-none"
												aria-hidden="true"
											>
												{line.kind === 'added' ? '+' : line.kind === 'removed' ? '−' : ' '}
											</span>
											<span>
												{#if line.kind === 'added'}<span class="sr-only">Added: </span>{/if}
												{#if line.kind === 'removed'}<span class="sr-only">Removed: </span>{/if}
												{line.text}
											</span>
										</p>
									{/if}
								{/each}
							</div>
						{:else}
							<div class="fade space-y-3">
								<p>{doc.diffNote}</p>
								{#if data.compare}
									<a href={data.compare} rel="external noreferrer" class={linkClass}>
										<SetIcon name="external-link" class="size-4" /> Compare on GitHub
									</a>
								{/if}
							</div>
						{/if}
					{/await}
				{/if}
			</div>
		</section>

		<!-- The review form -->
		<aside
			class="min-h-0 flex-col overflow-y-auto border-muted-foreground/30 p-4 lg:border-l {pane ===
			'review'
				? 'flex'
				: 'hidden'} lg:flex"
			aria-label="Your review"
		>
			<h2 class="mb-3 flex items-center gap-2 text-lg font-bold">
				<SetIcon name="clipboard-check" class="size-5 text-primary" /> Your review
			</h2>

			{#if form?.saved}
				<div class="pop space-y-4">
					<p role="status" class="flex items-center gap-3 text-lg font-semibold">
						<SetIcon name="circle-check" class="size-9 shrink-0 text-primary" />
						Saved. Thank you.
					</p>
					{#if form.next}
						<a
							href={resolve('/(member)/review/[...slug]', { slug: form.next.slug })}
							class="group flex items-center justify-between gap-3 rounded-2xl bg-primary px-4 py-3 font-semibold text-primary-foreground transition hover:opacity-90"
						>
							<span>
								<span class="block text-xs font-normal opacity-80">Next page to review</span>
								{form.next.title}
							</span>
							<SetIcon
								name="arrow-right"
								class="size-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
							/>
						</a>
					{/if}
					{#if data.canPublish}
						<a href={resolve('/(member)/publish')} class={linkClass}>
							<SetIcon name="send" class="size-4" /> Go to the Publish screen
						</a>
					{/if}
					<a href={resolve('/(member)/review')} class={linkClass}>
						<SetIcon name="arrow-left" class="size-4" /> Back to the queue
					</a>
				</div>
			{:else if !data.mayReview}
				<p class="rounded-xl border border-muted-foreground/40 p-3 text-sm text-muted-foreground">
					You can open this page to publish it, but you are not a reviewer for it, so you can not
					review or edit it.
				</p>
			{:else}
				<form
					method="POST"
					action="?/review"
					class="space-y-4"
					use:enhance={() =>
						async ({ update }) => {
							await update({ reset: false, invalidateAll: false });
						}}
				>
					<!-- The fingerprint of the text that was shown, so the review can't cover newer text -->
					<input type="hidden" name="seen" value={data.fingerprint ?? ''} />
					{#if data.draftSavedAt}
						<p
							class="rounded-xl border border-muted-foreground/40 p-3 text-sm text-muted-foreground"
						>
							This page has a draft that is not on the live site yet. Your review covers the draft.
						</p>
					{/if}
					<fieldset class="space-y-2">
						<legend class="sr-only">Outcome</legend>
						{#each outcomes as item (item.id)}
							<label
								class="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-foreground/15 p-3 transition duration-150 hover:border-primary has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-primary motion-reduce:transition-none"
							>
								<input
									type="radio"
									name="outcome"
									value={item.id}
									bind:group={outcome}
									required
									class="sr-only"
								/>
								<SetIcon name={item.icon} class="mt-0.5 size-5 shrink-0 text-primary" />
								<span>
									<span class="block font-semibold">{item.label}</span>
									<span class="block text-sm text-muted-foreground">{item.hint}</span>
								</span>
							</label>
						{/each}
					</fieldset>
					<div class="space-y-1">
						<label for="note" class="block font-semibold">
							Note
							<span
								class="font-normal {outcome === 'needs-work'
									? 'text-primary'
									: 'text-muted-foreground'}"
							>
								{outcome === 'needs-work' ? '(needed: say what to fix)' : '(optional)'}
							</span>
						</label>
						<textarea
							id="note"
							name="note"
							rows="4"
							maxlength="500"
							bind:value={note}
							aria-describedby="note-count"
							class="w-full rounded-xl border border-muted-foreground/50 bg-background px-3 py-2 {outcome ===
							'needs-work'
								? 'border-primary'
								: ''}"></textarea>
						<p id="note-count" class="text-xs text-muted-foreground">
							{note.length} of 500 characters
						</p>
					</div>
					{#if form?.error}
						<p role="alert" class="text-sm font-semibold text-primary">{form.error}</p>
					{/if}
					<button
						type="submit"
						class="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition duration-200 hover:-translate-y-0.5 hover:opacity-90 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
					>
						<SetIcon name="check" class="size-5" /> Save my review
					</button>
				</form>
			{/if}
		</aside>
	</div>
</div>

<style>
	.fade {
		animation: rise 0.3s ease-out both;
	}
	.pop {
		animation: rise 0.4s ease-out both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(0.5rem);
		}
	}

	/* The page text. A callout is a `:::` block in the page. */
	.doc :global(.callout) {
		margin: 1rem 0;
		padding: 0.75rem 1rem;
		border-left: 4px solid var(--primary);
		border-radius: 0.5rem;
		background: color-mix(in srgb, var(--primary) 10%, transparent);
	}
	.doc :global(.callout-title) {
		margin: 0 0 0.25rem;
		font-weight: 700;
	}
	.doc :global(.callout > :last-child) {
		margin-bottom: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.fade,
		.pop {
			animation: none;
		}
	}
</style>
