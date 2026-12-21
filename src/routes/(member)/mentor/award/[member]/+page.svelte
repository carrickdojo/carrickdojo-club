<script lang="ts">
	// Give one member a belt or an achievement. Each form lists only what they don't have yet.
	import { resolve } from '$app/paths';
	import { CATEGORIES } from '#lib/achievements.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import BeltShelf from '#lib/components/BeltShelf.svelte';
	import type { PageProps } from './$types';
	import Page from '#lib/components/Page.svelte';

	let { data, form }: PageProps = $props();

	// The achievements still to give, grouped by category in the order of the list
	let groups = $derived(
		CATEGORIES.map((category) => ({
			label: category.label,
			items: data.achievementChoices.filter((a) => a.category === category.id)
		})).filter((group) => group.items.length > 0)
	);

	const fieldClass = 'rounded border border-muted-foreground/50 bg-background px-3 py-2';
	const buttonClass =
		'rounded bg-primary px-5 py-2 font-semibold text-primary-foreground hover:opacity-90';
</script>

<svelte:head>
	<title>Give an award to {data.member.nickname} | CarrickDojo Club</title>
</svelte:head>

<Page>
	<div class="mb-6 flex items-center gap-4">
		<Avatar avatar={data.member.avatar} class="size-20" />
		<h1 class="text-3xl font-bold">{data.member.nickname}</h1>
	</div>

	{#if form?.awarded}
		<p role="status" class="mb-4 font-semibold">{form.awarded}</p>
	{:else if form?.error}
		<p role="alert" class="mb-4 font-semibold text-primary">{form.error}</p>
	{/if}

	<h2 class="mb-3 text-2xl font-bold">Belts</h2>
	<BeltShelf belts={data.belts} />
	{#if data.beltChoices.length > 0}
		<form method="POST" action="?/belt" class="mt-4 flex flex-wrap items-end gap-3">
			<div class="space-y-1">
				<label for="belt" class="block font-semibold">Give a belt</label>
				<select id="belt" name="belt" required class={fieldClass}>
					<option value="">Choose a belt</option>
					{#each data.beltChoices as belt (belt.id)}
						<option value={belt.id}>{belt.label}</option>
					{/each}
				</select>
			</div>
			<button type="submit" class={buttonClass}>Give belt</button>
		</form>
	{:else}
		<p class="mt-4">They have every belt.</p>
	{/if}

	<h2 class="mt-10 mb-3 text-2xl font-bold">Achievements</h2>
	{#if groups.length > 0}
		<form method="POST" action="?/achievement" class="flex flex-wrap items-end gap-3">
			<div class="space-y-1">
				<label for="achievement" class="block font-semibold">Give an achievement</label>
				<select id="achievement" name="achievement" required class={fieldClass}>
					<option value="">Choose an achievement</option>
					{#each groups as group (group.label)}
						<optgroup label={group.label}>
							{#each group.items as item (item.id)}
								<option value={item.id}>{item.title}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
			</div>
			<button type="submit" class={buttonClass}>Give achievement</button>
		</form>
	{:else}
		<p>They have every achievement.</p>
	{/if}

	<p class="mt-8 text-sm">
		<a href={resolve('/(member)/mentor/award')} class="underline">Choose someone else</a>
	</p>
</Page>
