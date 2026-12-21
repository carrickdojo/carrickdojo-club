<script lang="ts">
	// The gallery of Sionna's acts. Anyone can press Play to see one, and each act shows who made it.
	// It is where a ninja checks their own act. See "Add a mascot act" in the docs.
	import { onMount } from 'svelte';
	import { acts } from '#lib/mascot/acts.ts';
	import { mascot } from '#lib/mascot/mascot.svelte.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { KINDS, type ActKind } from '#lib/mascot/types.ts';
	import Page from '#lib/components/Page.svelte';

	// Said in plain words, in the order they happen
	const kinds: Record<ActKind, { title: string; text: string }> = {
		entrance: { title: 'Arrivals', text: 'How Sionna runs in from the side.' },
		act: { title: 'Acts', text: 'What Sionna does in the middle.' },
		exit: { title: 'Exits', text: 'How Sionna runs away.' },
		click: { title: 'Clicks', text: 'What happens when you click or tap Sionna.' }
	};

	// Checked in the browser, because the answer comes from the person's own computer and settings
	let lessMotion = $derived(!motion.allowed('sionna'));
	onMount(() => motion.init());
</script>

<svelte:head>
	<title>Sionna the robot | CarrickDojo Club</title>
	<meta
		name="description"
		content="Sionna is the CarrickDojo robot. Watch her acts, and see who made them."
	/>
</svelte:head>

<Page>
	<h1 class="font-heading text-3xl font-bold">Sionna the robot</h1>
	<p class="mt-3 max-w-prose text-lg">
		Sionna (SHIN-uh) is named after the river Shannon. She runs along the bottom of every page,
		stops in the middle, does something, and runs away. Each thing she does is an <strong>
			act
		</strong>, made by a mentor or a ninja. Press <strong>Play</strong> to see one.
	</p>
	{#if lessMotion}
		<p class="mt-3 rounded-lg border-2 border-foreground/20 p-3">
			Movement is turned off (in your browser or in your account settings), so Sionna is staying
			home. The acts are listed below.
		</p>
	{:else if !mascot.enabled}
		<p class="mt-3 rounded-lg border-2 border-foreground/20 p-3">
			Sionna is switched off in the footer, so she won't visit on her own. Play still works here.
		</p>
	{/if}
	<p class="mt-3 text-muted-foreground">
		Want to make an act? Read
		<a
			href="https://github.com/carrickdojo/carrickdojo-club/blob/main/src/content/team/how-to/add-a-mascot-act.md"
			rel="external noreferrer"
			class="font-semibold text-primary underline underline-offset-4"
		>
			Add a mascot act
		</a>
		(on GitHub, until the docs page is published).
	</p>

	{#each KINDS as kind (kind)}
		<section class="mt-8">
			<h2 class="font-heading text-xl font-bold">{kinds[kind].title}</h2>
			<p class="text-muted-foreground">{kinds[kind].text}</p>
			<ul class="mt-3 grid gap-3 sm:grid-cols-2">
				{#each acts.filter((act) => act.kind === kind) as act (act.id)}
					<li
						class="flex items-center justify-between gap-3 rounded-2xl border-2 border-foreground/15 p-4"
					>
						<div>
							<h3 class="font-semibold">{act.title}</h3>
							<p class="text-sm text-muted-foreground">By {act.author}</p>
							{#if act.days}
								<p class="text-sm text-muted-foreground">Only on {act.days.join(', ')}</p>
							{/if}
						</div>
						<button
							type="button"
							disabled={lessMotion}
							onclick={() => mascot.play(act.id)}
							class="rounded-full bg-primary px-4 py-1.5 font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40"
						>
							Play
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</Page>
