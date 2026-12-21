<script lang="ts">
	// The review queue. It lists the pages that need a review, most urgent first, as cards you can
	// filter by why they are waiting, and links to the screen where each is reviewed. Colours come
	// from the theme, so it works by day and by night.
	import LanguagesIcon from '@lucide/svelte/icons/languages';
	import { resolve } from '$app/paths';
	import AlarmClockIcon from '@lucide/svelte/icons/alarm-clock';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import FilePlusIcon from '@lucide/svelte/icons/file-plus';
	import FileWarningIcon from '@lucide/svelte/icons/file-warning';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import UsersIcon from '@lucide/svelte/icons/users';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data }: PageProps = $props();

	// The words and the icon for each reason a page is in the queue
	const reasons = {
		never: { label: 'Not reviewed yet', icon: FilePlusIcon },
		'needs-work': { label: 'Needs work', icon: FileWarningIcon },
		edited: { label: 'Edited since its last review', icon: PencilIcon },
		overdue: { label: 'Overdue', icon: AlarmClockIcon },
		'due-soon': { label: 'Due soon', icon: CalendarClockIcon }
	} as const;
	type Reason = keyof typeof reasons;

	// The filter: one reason, or everything
	let filter = $state<Reason | 'all'>('all');
	let shown = $derived(
		filter === 'all' ? data.items : data.items.filter((item) => item.state === filter)
	);
	// How many pages wait for each reason, so a chip only shows if it has something in it
	let counts = $derived(
		(Object.keys(reasons) as Reason[])
			.map((id) => ({ id, count: data.items.filter((item) => item.state === id).length }))
			.filter((entry) => entry.count > 0)
	);

	const chip =
		'flex items-center gap-1.5 rounded-full border border-muted/50 px-3 py-1 text-sm transition duration-150 hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:font-semibold motion-reduce:transition-none';
</script>

<svelte:head>
	<title>Review queue | CarrickDojo Club</title>
</svelte:head>

<Page>
	<header class="mb-4 flex items-center gap-3">
		<ClipboardCheckIcon class="size-8 shrink-0 text-accent" aria-hidden="true" />
		<div>
			<h1 class="text-3xl font-bold">Review queue</h1>
			<p class="text-muted">
				{#if data.items.length > 0}
					{data.items.length}
					{data.items.length === 1 ? 'page needs' : 'pages need'} a review, most urgent first. A page
					edited after its last review needs a new one.
				{:else}
					Every page you can review is up to date.
				{/if}
			</p>
		</div>
	</header>

	{#if data.items.length === 0}
		<div class="pop flex items-center gap-3 rounded-3xl border-2 border-fg/15 p-6">
			<CircleCheckIcon class="size-10 shrink-0 text-accent" aria-hidden="true" />
			<p class="text-lg font-semibold">Nothing to review. Well done.</p>
		</div>
	{:else}
		<div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by reason">
			<button
				type="button"
				class={chip}
				aria-pressed={filter === 'all'}
				onclick={() => (filter = 'all')}
			>
				All <span class="text-muted">{data.items.length}</span>
			</button>
			{#each counts as entry (entry.id)}
				{@const Icon = reasons[entry.id].icon}
				<button
					type="button"
					class={chip}
					aria-pressed={filter === entry.id}
					onclick={() => (filter = entry.id)}
				>
					<Icon class="size-4 text-accent" aria-hidden="true" />
					{reasons[entry.id].label}
					<span class="text-muted">{entry.count}</span>
				</button>
			{/each}
		</div>

		<ul class="grid gap-3 sm:grid-cols-2">
			{#each shown as item, index (item.slug)}
				{@const Icon = reasons[item.state].icon}
				<li class="card" style:--n={Math.min(index, 8)}>
					<a
						href={resolve('/(member)/review/[...slug]', { slug: item.slug })}
						class="group flex h-full flex-col gap-2 rounded-2xl border-2 border-fg/15 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0"
					>
						<span class="flex items-start gap-3">
							<span
								class="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-accent/10 text-accent"
							>
								<Icon class="size-5" aria-hidden="true" />
							</span>
							<span>
								<span class="block font-semibold">{item.title}</span>
								<span class="block text-sm text-muted">{reasons[item.state].label}</span>
							</span>
						</span>
						<span class="flex flex-wrap gap-1.5 text-xs">
							{#if item.reviewedOn}
								<span class="rounded-full border border-muted/40 px-2 py-0.5">
									Last reviewed {item.reviewedOn}
								</span>
							{/if}
							{#if !item.published}
								<span
									class="flex items-center gap-1 rounded-full border border-muted/40 px-2 py-0.5"
								>
									<EyeOffIcon class="size-3" aria-hidden="true" /> Not published
								</span>
							{/if}
							<span class="flex items-center gap-1 rounded-full border border-muted/40 px-2 py-0.5">
								{#if item.approver === 'mentor'}
									<UsersIcon class="size-3" aria-hidden="true" /> Mentor approves
								{:else if item.approver === 'translator'}
									<LanguagesIcon class="size-3" aria-hidden="true" /> Translator approves
								{:else}
									<ShieldCheckIcon class="size-3" aria-hidden="true" /> Safeguarding Officer approves
								{/if}
							</span>
						</span>
						<span class="mt-auto pt-1 font-semibold text-accent">
							Review
							<ArrowRightIcon
								class="inline size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
								aria-hidden="true"
							/>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	{#if data.pending.length > 0}
		<details class="group mt-6 rounded-2xl border border-muted/40 p-4">
			<summary
				class="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold"
			>
				Approved, waiting for the next rebuild ({data.pending.length})
				<ChevronDownIcon
					class="size-5 shrink-0 text-accent transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
					aria-hidden="true"
				/>
			</summary>
			<p class="mt-2 text-sm text-muted">
				These are approved here, but the site's review log doesn't have them yet. They count once
				the webmaster exports the reviews and the site is rebuilt.
			</p>
			<ul class="mt-2 space-y-1 text-sm">
				{#each data.pending as item (item.slug)}
					<li class="flex items-center gap-2">
						<CircleCheckIcon class="size-4 shrink-0 text-accent" aria-hidden="true" />
						{item.title} · approved {item.reviewedOn}
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</Page>

<style>
	/* The cards rise in one after another */
	.card {
		animation: rise 0.4s ease-out both;
		animation-delay: calc(var(--n) * 60ms);
	}
	.pop {
		animation: rise 0.5s ease-out both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(0.75rem);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.card,
		.pop {
			animation: none;
		}
	}
</style>
