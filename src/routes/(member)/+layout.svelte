<script lang="ts">
	// The frame for the member area: see MemberFrame.svelte (the public pages use it too, once
	// someone is known to be signed in).
	import MemberFrame from '#lib/components/MemberFrame.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
</script>

<MemberFrame {data}>
	{@render children()}
</MemberFrame>
