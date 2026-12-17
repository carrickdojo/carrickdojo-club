<script lang="ts">
	// The achievements a member has unlocked, grouped by category in the order of the list, with a
	// count. Used on the profile page and the achievements page.
	import { ACHIEVEMENTS, CATEGORIES, findAchievement } from '#lib/achievements.ts';
	import AchievementIcon from '#lib/components/AchievementIcon.svelte';

	// The unlocked achievements, newest first, as the server sends them
	let { unlocked }: { unlocked: { id: string }[] } = $props();

	// Each group is newest first, because the server sends them that way
	let groups = $derived(
		CATEGORIES.map((category) => ({
			label: category.label,
			items: unlocked.flatMap((entry) => {
				const achievement = findAchievement(entry.id);
				return achievement?.category === category.id ? [achievement] : [];
			})
		})).filter((group) => group.items.length > 0)
	);

	// A secret achievement counts only once it is unlocked
	let total = $derived(
		ACHIEVEMENTS.filter((a) => !a.secret || unlocked.some((entry) => entry.id === a.id)).length
	);
</script>

<p class="mb-4 text-sm text-muted">{unlocked.length} of {total} unlocked</p>

{#if groups.length === 0}
	<p>None yet. Your mentors give these out when you do something great.</p>
{:else}
	<div class="space-y-4">
		{#each groups as group (group.label)}
			<div>
				<h3 class="mb-2 font-semibold">{group.label}</h3>
				<ul class="grid gap-2 sm:grid-cols-2">
					{#each group.items as achievement (achievement.id)}
						<li class="flex gap-3 rounded border border-muted/30 p-3">
							<AchievementIcon name={achievement.icon} class="size-8 shrink-0 text-accent" />
							<div>
								<p class="font-semibold">{achievement.title}</p>
								<p class="text-sm text-muted">{achievement.description}</p>
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</div>
{/if}
