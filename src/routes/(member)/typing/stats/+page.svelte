<script lang="ts">
	// Your typing stats: the totals, a chart of your speed, the keys that need practice, your bests,
	// your recent sessions, and the controls to download or delete everything. Only you can see this
	// page. It is built from the member's totals (one read) and a page of recent sessions (one read),
	// so nothing here asks the database for more.
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import TypingProgress from '#lib/components/TypingProgress.svelte';
	import {
		describeChar,
		findLesson,
		LANGUAGE_NAMES,
		parseTestId,
		resultFrom,
		testLabel
	} from '#lib/typing.ts';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	// Overall speed and accuracy, from the totals
	const overall = $derived(resultFrom(data.summary.chars, data.summary.errors, data.summary.ms));

	// A key needs at least this many tries before it is judged, so one slip doesn't look like a habit
	const MIN_TRIES = 5;

	// The keys missed most often, as a share of the tries (the worst first)
	const trickyKeys = $derived(
		Object.entries(data.summary.keys)
			.map(([key, [hits, misses]]) => ({ key, misses, tries: hits + misses }))
			.filter((item) => item.misses > 0 && item.tries >= MIN_TRIES)
			.map((item) => ({ ...item, rate: Math.round((item.misses / item.tries) * 100) }))
			.sort((a, b) => b.rate - a.rate || b.misses - a.misses)
			.slice(0, 12)
	);

	// The slowest keys: the average time to hit them, in seconds
	const slowKeys = $derived(
		Object.entries(data.summary.keys)
			.filter(([, [hits]]) => hits >= MIN_TRIES)
			.map(([key, [hits, , ms]]) => ({ key, seconds: ms / hits / 1000 }))
			.sort((a, b) => b.seconds - a.seconds)
			.slice(0, 6)
	);

	// The mix-ups that happen most: the key that was wanted, then the one that was pressed
	const mixUps = $derived(
		Object.entries(data.summary.pairs)
			.map(([pair, count]) => ({ wanted: pair[0] ?? '', pressed: pair[1] ?? '', count }))
			.sort((a, b) => b.count - a.count)
			.slice(0, 8)
	);

	// The sessions on this page, oldest first, for the chart
	const points = $derived(
		[...data.sessions].reverse().map((session) => ({
			when: when(session.savedAt),
			test: name(session.lesson),
			wpm: session.wpm
		}))
	);

	// Improvement: the speed of the newest sessions on this page against the ones just before them.
	// (All kinds of test together, so it is a rough guide.)
	const improvement = $derived.by(() => {
		const count = Math.min(5, Math.floor(data.sessions.length / 2));
		if (count < 1) return undefined;
		const average = (items: typeof data.sessions) =>
			items.reduce((sum, item) => sum + item.wpm, 0) / items.length;
		const recent = average(data.sessions.slice(0, count));
		const before = average(data.sessions.slice(count, count * 2));
		return { count, recent, change: Math.round((recent - before) * 10) / 10 };
	});

	// Best result for each kind of test (from the totals), the most practised first
	const bests = $derived(
		Object.entries(data.summary.lessons)
			.map(([id, best]) => ({ id, ...best }))
			.sort((a, b) => b.n - a.n)
	);
	// How many saved sessions in each language (lessons are counted together)
	const languages = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const item of bests) {
			const test = parseTestId(item.id);
			const name = !test
				? 'Lessons'
				: test.mode === 'code'
					? 'Code'
					: (LANGUAGE_NAMES[test.language] ?? test.language);
			counts[name] = (counts[name] ?? 0) + item.n;
		}
		return Object.entries(counts).sort((a, b) => b[1] - a[1]);
	});
	const mostSessions = $derived(Math.max(1, ...languages.map(([, count]) => count)));

	// The name of a test or lesson for people
	function name(id: string): string {
		return findLesson(id)?.title ?? testLabel(id);
	}

	// A saved time shown in Irish time, such as "18 Dec 2026, 19:05"
	function when(iso: string): string {
		return new Date(iso).toLocaleString('en-IE', {
			timeZone: 'Europe/Dublin',
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	const panel = 'rounded border border-muted-foreground/30 p-4';
	const h2Class = 'mb-3 font-heading text-lg font-semibold';
	const quietButtonClass =
		'rounded border border-muted-foreground/50 px-4 py-1.5 font-semibold hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
</script>

<!-- A key drawn like a keyboard key. A space is shown as the word "space". -->
{#snippet cap(key: string)}
	<span
		class="inline-block min-w-10 rounded border border-b-4 border-muted-foreground/40 bg-muted-foreground/10 px-2 py-0.5 text-center font-heading text-xl font-bold"
		aria-hidden="true"
	>
		{describeChar(key)}
	</span>
{/snippet}

<svelte:head>
	<title>Your typing stats | CarrickDojo Club</title>
</svelte:head>

<Page class="space-y-6">
	<div>
		<h1 class="mb-2 text-3xl font-bold">Your typing stats</h1>
		<p class="text-sm">
			<a href={resolve('/(member)/typing')} class="underline">Back to practising</a>
		</p>
	</div>

	{#if form?.error}
		<p class="font-semibold" role="alert">{form.error}</p>
	{:else if form?.deleted}
		<p class="font-semibold" role="status">That session is deleted, and your totals are updated.</p>
	{:else if form?.deletedAll}
		<p class="font-semibold" role="status">All your typing stats are deleted.</p>
	{/if}

	{#if data.summary.sessions === 0}
		<p>
			You haven't saved a typing session yet. When a test ends, choose <strong>
				Save this session
			</strong>
			and it will show up here.
			<a href={resolve('/(member)/typing')} class="underline">Start typing</a>
		</p>
	{:else}
		<dl class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
			{@render tile('Best speed', `${data.summary.bestWpm}`, 'wpm')}
			{@render tile('Usual speed', `${overall.wpm}`, 'wpm')}
			{@render tile('Usual accuracy', `${overall.accuracy}%`)}
			{@render tile('Days in a row', `${data.summary.streak}`)}
			{@render tile('Saved sessions', `${data.summary.sessions}`)}
			{@render tile('Time practising', `${Math.round(data.summary.ms / 60000)}`, 'min')}
		</dl>

		<section aria-labelledby="speed" class={panel}>
			<h2 id="speed" class={h2Class}>Speed over your recent sessions</h2>
			{#if points.length > 1}
				<TypingProgress {points} />
				{#if improvement}
					<p class="mt-3 text-center">
						Your last {improvement.count}
						{improvement.count === 1 ? 'session averages' : 'sessions average'}
						<strong class="font-heading text-primary">{Math.round(improvement.recent)} wpm</strong>,
						{#if improvement.change > 0}
							<strong>{improvement.change} more</strong>
						{:else if improvement.change < 0}
							<strong>{-improvement.change} less</strong>
						{:else}
							<strong>the same</strong>
						{/if}
						than the {improvement.count} before.
					</p>
				{/if}
			{:else}
				<p class="text-muted-foreground">Save a few more sessions to see a line here.</p>
			{/if}
		</section>

		<div class="grid gap-6 lg:grid-cols-2">
			<section aria-labelledby="tricky" class={panel}>
				<h2 id="tricky" class={h2Class}>Keys to practise</h2>
				{#if trickyKeys.length > 0}
					<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
						{#each trickyKeys as item (item.key)}
							<li>
								<span class="sr-only">
									“{describeChar(item.key)}”: missed {item.rate}% of the time ({item.misses} of {item.tries})
								</span>
								<span aria-hidden="true">
									{@render cap(item.key)}
									<span class="mt-1 block text-sm">{item.rate}% missed</span>
									<!-- A bar as well as the number, so the size can be seen -->
									<span class="mt-1 block h-2 rounded bg-muted-foreground/20">
										<span class="block h-2 rounded bg-primary" style="width: {item.rate}%"></span>
									</span>
								</span>
							</li>
						{/each}
					</ul>
					<p class="mt-3 text-sm text-muted-foreground">
						A key shows here after at least {MIN_TRIES} tries.
					</p>
				{:else}
					<p class="text-muted-foreground">No key stands out yet. That is a good sign.</p>
				{/if}
			</section>

			<section aria-labelledby="mixups" class={panel}>
				<h2 id="mixups" class={h2Class}>Mix-ups</h2>
				{#if mixUps.length > 0}
					<ul class="space-y-2">
						{#each mixUps as item (item.wanted + item.pressed)}
							<li>
								<span class="sr-only">
									Wanted “{describeChar(item.wanted)}”, pressed “{describeChar(item.pressed)}”: {item.count}
									{item.count === 1 ? 'time' : 'times'}
								</span>
								<span class="flex items-center gap-2" aria-hidden="true">
									{@render cap(item.wanted)}
									<span class="text-muted-foreground">→</span>
									{@render cap(item.pressed)}
									<span class="text-muted-foreground">× {item.count}</span>
								</span>
							</li>
						{/each}
					</ul>
					<p class="mt-3 text-sm text-muted-foreground">
						The key you wanted, then the key you pressed.
					</p>
				{:else}
					<p class="text-muted-foreground">No mix-ups saved.</p>
				{/if}
			</section>

			<section aria-labelledby="slow" class={panel}>
				<h2 id="slow" class={h2Class}>Slowest keys</h2>
				{#if slowKeys.length > 0}
					<ul class="space-y-2">
						{#each slowKeys as item (item.key)}
							<li>
								<span class="sr-only">
									“{describeChar(item.key)}”: about {item.seconds.toFixed(2)} seconds
								</span>
								<span class="flex items-center gap-3" aria-hidden="true">
									{@render cap(item.key)}
									<span>about {item.seconds.toFixed(2)} s</span>
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="text-muted-foreground">Keep practising and this will fill in.</p>
				{/if}
			</section>

			<section aria-labelledby="languages" class={panel}>
				<h2 id="languages" class={h2Class}>Your languages</h2>
				<ul class="space-y-3">
					{#each languages as [language, count] (language)}
						<li>
							<span class="flex justify-between text-sm">
								<span>{language}</span>
								<span class="text-muted-foreground">
									{count}
									{count === 1 ? 'session' : 'sessions'}
								</span>
							</span>
							<span class="mt-1 block h-2 rounded bg-muted-foreground/20" aria-hidden="true">
								<span
									class="block h-2 rounded bg-primary"
									style="width: {(count / mostSessions) * 100}%"
								></span>
							</span>
						</li>
					{/each}
				</ul>
			</section>
		</div>

		<section aria-labelledby="bests" class={panel}>
			<h2 id="bests" class={h2Class}>Your best for each test</h2>
			<div class="overflow-x-auto">
				<table class="w-full text-left">
					<thead>
						<tr class="border-b border-muted-foreground/40 text-sm text-muted-foreground">
							<th scope="col" class="py-1 pr-3 font-normal">Test</th>
							<th scope="col" class="py-1 pr-3 font-normal">Sessions</th>
							<th scope="col" class="py-1 pr-3 font-normal">Best speed</th>
							<th scope="col" class="py-1 font-normal">Best accuracy</th>
						</tr>
					</thead>
					<tbody>
						{#each bests as item (item.id)}
							<tr class="border-b border-muted-foreground/20">
								<td class="py-1 pr-3">{name(item.id)}</td>
								<td class="py-1 pr-3">{item.n}</td>
								<td class="py-1 pr-3 font-heading">{item.bestWpm} wpm</td>
								<td class="py-1 font-heading">{item.bestAccuracy}%</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section aria-labelledby="sessions" class={panel}>
			<h2 id="sessions" class={h2Class}>Your saved sessions</h2>
			<div class="overflow-x-auto">
				<table class="w-full text-left">
					<thead>
						<tr class="border-b border-muted-foreground/40 text-sm text-muted-foreground">
							<th scope="col" class="py-1 pr-3 font-normal">Saved</th>
							<th scope="col" class="py-1 pr-3 font-normal">Test</th>
							<th scope="col" class="py-1 pr-3 font-normal">Speed</th>
							<th scope="col" class="py-1 pr-3 font-normal">Right</th>
							<th scope="col" class="py-1 font-normal"><span class="sr-only">Delete</span></th>
						</tr>
					</thead>
					<tbody>
						{#each data.sessions as session (session.id)}
							<tr class="border-b border-muted-foreground/20">
								<td class="py-1 pr-3">{when(session.savedAt)}</td>
								<td class="py-1 pr-3">{name(session.lesson)}</td>
								<td class="py-1 pr-3 font-heading">{session.wpm} wpm</td>
								<td class="py-1 pr-3 font-heading">{session.accuracy}%</td>
								<td class="py-1">
									<form method="POST" action="?/deleteSession" use:enhance>
										<input type="hidden" name="id" value={session.id} />
										<button
											type="submit"
											class="underline"
											aria-label="Delete the session saved {when(session.savedAt)}"
										>
											Delete
										</button>
									</form>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if data.more}
				<p class="mt-3">
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the address is made with resolve(), then only a ?before= is added -->
					<a
						href="{resolve('/(member)/typing/stats')}?before={encodeURIComponent(
							data.sessions[data.sessions.length - 1]?.savedAt ?? ''
						)}"
						class="underline"
					>
						Older sessions
					</a>
				</p>
			{/if}
		</section>
	{/if}

	<section aria-labelledby="yourdata" class={panel}>
		<h2 id="yourdata" class={h2Class}>Your data</h2>
		<p class="mb-3">
			We keep, for each session you save: the test (such as time 15 in Irish) or lesson, the date,
			how long it took, your speed, your accuracy, and a count for each key (hits, misses and time).
			We never keep what you typed, or the second-by-second chart. Only you can see this. Mentors
			and staff can't see your typing stats, and they are deleted with your account.
		</p>
		<p class="mb-3">
			<!-- A file download, not a page, so it is not made with resolve() -->
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href="/typing/export?format=json" download class="underline">Download everything (JSON)</a>
			·
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href="/typing/export?format=csv" download class="underline">Download sessions (CSV)</a>
		</p>
		{#if data.summary.sessions > 0}
			<form method="POST" action="?/deleteAll" use:enhance class="space-y-2">
				<label class="flex items-center gap-2">
					<input type="checkbox" name="confirm" value="yes" />
					Yes, delete all my typing stats. This can't be undone.
				</label>
				<button type="submit" class={quietButtonClass}>Delete my typing stats</button>
			</form>
		{/if}
	</section>
</Page>

<!-- One tile in the row at the top: a small label, the number, and an optional unit -->
{#snippet tile(label: string, value: string, unit?: string)}
	<div class="rounded border border-muted-foreground/30 p-3">
		<dt class="text-sm text-muted-foreground">{label}</dt>
		<dd class="font-heading text-2xl font-semibold text-primary">
			{value}{#if unit}<span class="ml-1 text-sm font-normal text-muted-foreground">
					{unit}
				</span>{/if}
		</dd>
	</div>
{/snippet}
