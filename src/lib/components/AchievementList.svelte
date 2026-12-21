<script lang="ts">
	// The achievements a member has unlocked, grouped by category in the order of the list, with a
	// count. Used on the profile page, the achievements page and the public achievements page.
	// With `showLocked` the ones not yet earned are shown faded too. With `visitor` (someone who is not
	// a member) every achievement is shown faded, as the ones they could earn by joining.
	// Wherever the faded ones show there are filters (earned or not yet, and by rarity). A member's
	// pinned cards (up to three, pinned from the big view) come first in a "Favourites" group.
	import { ACHIEVEMENTS, CATEGORIES, findAchievement } from '#lib/achievements.ts';
	import type { Achievement, InspectTarget } from '#lib/achievements.ts';
	import AchievementCard from '#lib/components/AchievementCard.svelte';
	import AchievementInspect from '#lib/components/AchievementInspect.svelte';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { RARITIES, findRarity } from '#lib/rarity.ts';

	// The unlocked achievements, newest first, as the server sends them
	let {
		unlocked,
		showLocked = false,
		visitor = false
	}: {
		unlocked: { id: string; awardedAt?: string; pinned?: boolean }[];
		showLocked?: boolean;
		visitor?: boolean;
	} = $props();

	// The card that is open big, if any
	let target = $state<InspectTarget>();

	const withLocked = $derived(showLocked || visitor);
	const isUnlocked = (achievement: Achievement) =>
		unlocked.some((entry) => entry.id === achievement.id);

	// The filters: earned or not yet, and one rarity
	let show = $state<'all' | 'earned' | 'todo'>('all');
	let onlyRarity = $state<string>();
	const passes = (achievement: Achievement, held: boolean) =>
		(show === 'all' || (show === 'earned') === held) &&
		(onlyRarity === undefined || findRarity(achievement.rarity).id === onlyRarity);

	// The pinned cards first, then each category newest first (as the server sends them), then the
	// ones still to earn
	let groups = $derived.by(() => {
		const pinnedIds = visitor
			? []
			: unlocked.filter((entry) => entry.pinned).map((entry) => entry.id);
		const favourites = pinnedIds.flatMap((id) => {
			const achievement = findAchievement(id);
			return achievement ? [{ achievement, held: true }] : [];
		});
		const rest = CATEGORIES.map((category) => {
			const held = unlocked.flatMap((entry) => {
				const achievement = findAchievement(entry.id);
				return achievement?.category === category.id && !pinnedIds.includes(entry.id)
					? [achievement]
					: [];
			});
			const locked = withLocked
				? ACHIEVEMENTS.filter((a) => a.category === category.id && !a.secret && !isUnlocked(a))
				: [];
			return {
				label: category.label,
				items: [
					...held.map((achievement) => ({ achievement, held: true })),
					...locked.map((achievement) => ({ achievement, held: false }))
				]
			};
		});
		return [{ label: '★ Favourites', items: favourites }, ...rest]
			.map((group) => ({
				...group,
				items: group.items.filter((item) => passes(item.achievement, item.held))
			}))
			.filter((group) => group.items.length > 0);
	});

	const pinnedNow = $derived(
		target
			? (unlocked.find((entry) => entry.id === target?.achievement.id)?.pinned ?? false)
			: false
	);

	// Pins or unpins the open card and refreshes the page's data. Gives back what went wrong, if anything.
	async function pin(pinned: boolean): Promise<string | undefined> {
		if (!target) return undefined;
		try {
			const response = await fetch(resolve('/api/achievement-pin'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ id: target.achievement.id, pinned })
			});
			const answer = (await response.json()) as { ok: boolean; reason?: string };
			if (!answer.ok) return answer.reason ?? 'That did not work. Try again.';
			await invalidateAll();
		} catch {
			return 'That did not work. Try again.';
		}
		return undefined;
	}

	// A secret achievement counts only once it is unlocked
	let total = $derived(
		ACHIEVEMENTS.filter((a) => !a.secret || unlocked.some((entry) => entry.id === a.id)).length
	);
	let secretLeft = $derived(ACHIEVEMENTS.filter((a) => a.secret && !isUnlocked(a)).length);

	// The rarities that some achievement has, for the key
	let rarities = $derived(
		RARITIES.filter((rarity) => ACHIEVEMENTS.some((a) => findRarity(a.rarity).id === rarity.id))
	);
</script>

<p class="mb-2 text-sm text-muted-foreground">
	{#if visitor}
		{total} achievements to earn
	{:else}
		{unlocked.length} of {total} unlocked
	{/if}
</p>

{#if withLocked}
	<div class="mb-4 flex flex-wrap items-center gap-2 text-sm">
		{#if !visitor}
			{#each [['all', 'All'], ['earned', 'Earned'], ['todo', 'Not yet']] as const as [value, label] (value)}
				<button
					type="button"
					aria-pressed={show === value}
					onclick={() => (show = value)}
					class="rounded border px-3 py-1 {show === value
						? 'border-primary bg-primary font-semibold text-primary-foreground'
						: 'border-muted-foreground/50 hover:border-primary'}"
				>
					{label}
				</button>
			{/each}
			<span class="mx-1 text-muted-foreground" aria-hidden="true">|</span>
		{/if}
		{#each rarities as rarity (rarity.id)}
			<button
				type="button"
				aria-pressed={onlyRarity === rarity.id}
				onclick={() => (onlyRarity = onlyRarity === rarity.id ? undefined : rarity.id)}
				class="rounded border px-3 py-1 font-semibold {rarity.text} {onlyRarity === rarity.id
					? 'border-current bg-current/15'
					: 'border-muted-foreground/50 hover:border-current'}"
			>
				{rarity.label}
			</button>
		{/each}
	</div>
{/if}

{#if groups.length === 0}
	<p>
		{unlocked.length === 0 && !withLocked
			? 'None yet. Your mentors give these out when you do something great.'
			: 'Nothing matches those filters.'}
	</p>
{:else}
	<div class="space-y-4">
		{#each groups as group (group.label)}
			<div>
				<h3 class="mb-2 font-semibold">{group.label}</h3>
				<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
					{#each group.items as { achievement, held } (achievement.id)}
						<li>
							<AchievementCard
								{achievement}
								{held}
								{visitor}
								number={ACHIEVEMENTS.indexOf(achievement) + 1}
								inspecting={target?.achievement.id === achievement.id}
								onopen={(source: HTMLElement) =>
									(target = {
										achievement,
										held,
										number: ACHIEVEMENTS.indexOf(achievement) + 1,
										source,
										awardedAt: unlocked.find((entry) => entry.id === achievement.id)?.awardedAt
									})}
							/>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
	{#if withLocked && secretLeft > 0}
		<p class="mt-4 text-sm text-muted-foreground">
			🔒 {secretLeft} secret {secretLeft === 1 ? 'achievement' : 'achievements'} to find
		</p>
	{/if}
{/if}

<AchievementInspect
	{target}
	{visitor}
	pinned={pinnedNow}
	onpin={visitor ? undefined : pin}
	onclose={() => (target = undefined)}
/>
