<script lang="ts">
	// The mentor page: today's polls with buttons to close one early or sign everyone out. The
	// numbers come from +page.server.ts and refresh by themselves every 30 seconds.
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Reload the page's data every 30 seconds. The function returned from $effect runs when the
	// page is left, and stops the timer so it doesn't keep running.
	$effect(() => {
		const refresh = setInterval(() => void invalidateAll(), 30_000);
		return () => clearInterval(refresh);
	});

	// A time such as 19:00, in Irish time
	const time = (date: Date) =>
		date.toLocaleTimeString('en-IE', {
			timeZone: 'Europe/Dublin',
			hour: '2-digit',
			minute: '2-digit'
		});

	// Tailwind classes shared by the buttons on this page
	const buttonClass = 'rounded bg-accent px-4 py-1 font-semibold text-bg hover:opacity-90';
</script>

<svelte:head>
	<title>Mentor | CarrickDojo Club</title>
</svelte:head>

<article class="mx-auto w-full max-w-3xl space-y-8 p-6">
	<h1 class="text-3xl font-bold">Mentor</h1>

	{#if form?.message}
		<p role="status" class="font-semibold text-accent">{form.message}</p>
	{/if}

	{#if data.offline}
		<p class="text-muted">Live counts aren't available right now. Retrying every 30 seconds.</p>
	{/if}

	<p>
		{data.signedIn ?? '–'} ninjas signed in.
		<a href={resolve('/screen/polls')} class="text-accent underline underline-offset-4">
			Open the projector screen
		</a>
	</p>

	<section class="space-y-4">
		<h2 class="text-2xl font-semibold">Today's polls</h2>

		{#if data.questionnaires.length === 0}
			<p>No polls today.</p>
		{:else}
			<ul class="space-y-4">
				{#each data.questionnaires as q (q.slug)}
					<li class="space-y-2 rounded border border-muted/30 p-4">
						<div class="flex flex-wrap items-baseline justify-between gap-2">
							<a
								href={resolve('/polls/[slug]', { slug: q.slug })}
								class="font-semibold underline underline-offset-4"
							>
								{q.title}
							</a>
							<span class="text-muted">
								{q.status === 'upcoming'
									? `Opens ${time(q.opens)}`
									: q.status === 'open'
										? `Open until ${time(q.closes)}`
										: 'Closed'}
							</span>
						</div>

						{#if q.status !== 'upcoming'}
							<p>{q.voted} {q.voted === 1 ? 'vote' : 'votes'}</p>
						{/if}

						{#if q.status === 'open'}
							<form method="POST" action="?/close" class="flex flex-wrap items-center gap-4">
								<input type="hidden" name="slug" value={q.slug} />
								<label class="flex items-center gap-2">
									<input type="checkbox" required />
									Yes, close it now
								</label>
								<button type="submit" class={buttonClass}>Close now</button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="space-y-4">
		<h2 class="text-2xl font-semibold">End of the night</h2>
		<form method="POST" action="?/signoutEveryone" class="flex flex-wrap items-center gap-4">
			<label class="flex items-center gap-2">
				<input type="checkbox" required />
				Yes, sign out every ninja
			</label>
			<button type="submit" class={buttonClass}>Sign everyone out</button>
		</form>
	</section>

	<form method="POST" action="?/signout">
		<button type="submit" class="text-muted underline underline-offset-4 hover:text-fg">
			I'm finished
		</button>
	</form>
</article>
