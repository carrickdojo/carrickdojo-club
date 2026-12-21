<script lang="ts">
	// A holding page: sessions are planned but not built yet. It says so kindly and points to what
	// there is to do in the meantime.
	import { resolve } from '$app/paths';
	import NavIcon from '#lib/components/NavIcon.svelte';
	import Page from '#lib/components/Page.svelte';
</script>

<svelte:head>
	<title>Sessions | CarrickDojo Club</title>
</svelte:head>

<Page width="narrow">
	<h1 class="mb-3 flex items-center gap-3 text-4xl font-bold">
		<span class="flex size-12 items-center justify-center rounded-full bg-cat-sessions text-black">
			<NavIcon name="calendar" class="size-7" />
		</span>
		Sessions
	</h1>
	<p class="mb-4 text-lg">Sessions are coming soon.</p>
	<p class="mb-6">
		This will be the place for each CoderDojo session: what we are making, what to do next and how
		to hand it in. We are still building it, so there is nothing to do here yet.
	</p>
	<p class="font-semibold">While you wait, you could:</p>
	<ul class="mt-2 list-disc space-y-1 pl-6">
		<li>
			start something in <a href={resolve('/(member)/projects')} class="underline">Projects</a>,
		</li>
		<li>
			practise in <a href={resolve('/(member)/typing')} class="underline">Typing</a>, or
		</li>
		<li>
			see what you have earned in
			<a href={resolve('/(member)/mise/achievements')} class="underline">Achievements</a>.
		</li>
	</ul>
</Page>
