<script lang="ts">
	import { resolve } from '$app/paths';
	import { AUDIENCE_LABELS } from '#lib/content-schema.ts';
	import type { Page } from '#lib/content.ts';
	import { tags } from '../../content/docs/tags';

	let { doc }: { doc: Page } = $props();

	const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs';
	const quiet = `${base} bg-muted/10 text-muted`;
	const strong = `${base} bg-fg/10 font-semibold text-fg`;
	const warning = `${base} bg-accent/15 font-semibold text-accent ring-1 ring-accent/40 ring-inset`;

	const STATUS = {
		'needs-review': { icon: '👀', label: 'Needs review', style: warning },
		reviewed: { icon: '✅', label: 'Reviewed', style: strong },
		deprecated: { icon: '🗑️', label: 'Deprecated', style: warning }
	} as const;
	const status = $derived(STATUS[doc.status]);

	const day = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-IE', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			timeZone: 'UTC'
		});

	const ninjaChecked = $derived(doc.lastReview?.role === 'ninja');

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
			<a href={resolve('/docs/tags/[tag]', { tag: slug })} class="hover:text-accent">
				{tagInfo(slug)?.icon ?? '🏷️'}
				{tagInfo(slug)?.title ?? slug}
			</a>
		</li>
	{/each}
</ul>
