<script lang="ts">
	import type { docs } from '#lib/docs.ts';
	import { tags } from '../../content/docs/tags';

	let { doc }: { doc: (typeof docs)[number] } = $props();

	const base = 'rounded-full border px-2 py-0.5 text-xs';
	const quiet = `${base} border-muted/40 text-muted`;
	const warning = `${base} border-accent font-semibold text-accent`;

	const tagTitle = (slug: string) => tags.find((tag) => tag.slug === slug)?.title ?? slug;
</script>

<ul class="not-prose mb-6 flex flex-wrap gap-2">
	<li class={doc.status === 'reviewed' ? quiet : warning}>{doc.status}</li>
	<li class={quiet}>{doc.volatility} volatility</li>
	{#if doc.overdue}
		<li class={warning}>Review overdue since {doc.dueOn}</li>
	{/if}
	{#if doc.versionDrift}
		<li class={warning}>
			Written for {doc.versionDrift.name}
			{doc.versionDrift.wrote}, now {doc.versionDrift.now}
		</li>
	{/if}
	{#if doc.assisted}
		<li class={quiet}>AI helped write this</li>
	{/if}
	{#each doc.tags ?? [] as tag (tag)}
		<li class={quiet}>{tagTitle(tag)}</li>
	{/each}
</ul>
