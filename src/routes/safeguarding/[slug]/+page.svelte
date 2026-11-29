<script lang="ts">
	import ContentPage from '#lib/components/ContentPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ContentPage page={data.page} sectionTitle="Safeguarding" image={data.image}>
	<data.content />
</ContentPage>
