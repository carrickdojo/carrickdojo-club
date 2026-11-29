<script lang="ts">
	import SectionLayout from '#lib/components/SectionLayout.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<SectionLayout area="safeguarding" {children} />
