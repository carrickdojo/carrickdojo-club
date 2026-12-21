<script lang="ts">
	// The row of small labels under a page's title: status, audience, freshness, who checked it,
	// tool version drift, AI help and tags. `doc` is a page from the content loader.
	import { resolve } from '$app/paths';
	import { AUDIENCE_LABELS } from '#lib/content-schema.ts';
	import type { Page } from '#lib/content.ts';
	import { tags } from '../../content/team/tags';

	let { doc }: { doc: Page } = $props();

	// Tailwind classes. `base` is the shared shape, and the others add a quiet, strong or
	// warning look. Meaning is never carried by colour alone: every badge has an icon and words.
	const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs';
	const quiet = `${base} bg-muted-foreground/10 text-muted-foreground`;
	const strong = `${base} bg-foreground/10 font-semibold text-foreground`;
	const warning = `${base} bg-primary/15 font-semibold text-primary ring-1 ring-primary/40 ring-inset`;

	// The icon, words and look for each status a page can have
	const STATUS = {
		'needs-review': { icon: '👀', label: 'Needs review', style: warning },
		reviewed: { icon: '✅', label: 'Reviewed', style: strong },
		deprecated: { icon: '🗑️', label: 'Deprecated', style: warning }
	} as const;
	const status = $derived(STATUS[doc.status]);

	// A date such as '2026-11-29' written as '29 Nov 2026'
	const day = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			timeZone: 'UTC'
		});

	// True if the latest review was by a ninja, so readers know a young person checked it
	const ninjaChecked = $derived(doc.lastReview?.role === 'ninja');

	// Looks up a tag's icon and title in tags.ts, or undefined if the tag isn't listed there
	const tagInfo = (slug: string) => tags.find((tag) => tag.slug === slug);
</script>

<ul class="not-prose mb-6 flex flex-wrap gap-2">
	<li class={status.style}>{status.icon} {status.label}</li>
	{#if !doc.published}
		<li class={warning}>🚧 Not published</li>
	{/if}
	{#if doc.audienceSet && doc.audience !== 'everyone'}
		<li class={quiet}>{AUDIENCE_LABELS[doc.audience]}</li>
	{/if}
	<!-- Freshness only means something once a mentor has reviewed the page -->
	{#if doc.status === 'reviewed' && doc.reviewedOn && doc.dueOn}
		<li class={strong}>🛡️ Trusted by a mentor · {day(doc.reviewedOn)}</li>
		{#if doc.overdue}
			<li class={warning}>🥀 Overdue for review since {day(doc.dueOn)}</li>
		{:else if doc.dueSoon}
			<li class={warning}>🍂 Review due {day(doc.dueOn)}</li>
		{:else}
			<li class={quiet}>🌱 Fresh</li>
		{/if}
	{/if}
	{#if doc.editedSinceReview}
		<li class={warning}>✏️ Edited since its last review</li>
	{/if}
	{#if ninjaChecked}
		<li class={quiet}>🥷 Checked by a ninja</li>
	{/if}
	{#if doc.versionDrift}
		<li class={warning}>
			🧭 Written for {doc.versionDrift.name}
			{doc.versionDrift.wrote}, now {doc.versionDrift.now}
		</li>
	{/if}
	{#if doc.assisted}
		<li class={quiet}>🤖 AI helped write this</li>
	{/if}
	{#each doc.tags ?? [] as slug (slug)}
		<li class={quiet}>
			<a href={resolve('/(public)/team/tags/[tag]', { tag: slug })} class="hover:text-primary">
				{tagInfo(slug)?.icon ?? '🏷️'}
				{tagInfo(slug)?.title ?? slug}
			</a>
		</li>
	{/each}
</ul>
