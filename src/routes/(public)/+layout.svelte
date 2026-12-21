<script lang="ts">
	// The frame for the public pages. These pages are built in advance and shared by everyone, so
	// they can't know who is signed in. They are drawn inside the same frame as the member area but
	// without a sidebar; once the header's question to the site (`/api/session`, asked once) says
	// someone is signed in, the answer holds the sidebar's data and the sidebar appears beside the
	// page without the page being drawn again (see MemberFrame.svelte).
	import MemberFrame from '#lib/components/MemberFrame.svelte';
	import { session } from '#lib/session.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<MemberFrame data={session.signedIn === true ? session.sidebar : undefined}>
	{@render children()}
</MemberFrame>
