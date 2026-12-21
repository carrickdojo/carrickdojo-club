<script lang="ts">
	// Celebrates achievements the member has just earned, one after another. With the "Achievement
	// celebrations" movement setting on, each opens as a full reveal (AchievementInspect: the card
	// drops in face down, flips with its fanfare and bursts). With it off, a small message appears
	// instead, with the fanfare still playing if the sound is on, and a button to look at the card. It
	// is in the page layout, so it works on every page. Only runs for a signed-in member.
	import { afterNavigate } from '$app/navigation';
	import { ACHIEVEMENTS, findAchievement } from '#lib/achievements.ts';
	import type { Achievement, InspectTarget } from '#lib/achievements.ts';
	import AchievementInspect from '#lib/components/AchievementInspect.svelte';
	import { celebration } from '#lib/celebration.svelte.ts';
	import { motion } from '#lib/motion.svelte.ts';
	import { findRarity } from '#lib/rarity.ts';
	import { sound } from '#lib/sound.svelte.ts';

	let target = $state<InspectTarget>();
	let toast = $state<{ achievement: Achievement; awardedAt: string }>();
	// True between one celebration ending and the next starting, so they do not run into each other
	let resting = $state(false);

	const current = $derived(celebration.queue[0]);

	afterNavigate(() => void celebration.refresh());

	$effect(() => {
		if (!current || target || toast || resting || !motion.loaded) return;
		const achievement = findAchievement(current.id);
		if (!achievement) {
			celebration.finish(current.id);
			return;
		}
		if (motion.allowed('celebrations')) {
			target = {
				achievement,
				held: true,
				number: ACHIEVEMENTS.indexOf(achievement) + 1,
				awardedAt: current.awardedAt,
				reveal: true
			};
		} else {
			toast = { achievement, awardedAt: current.awardedAt };
			sound.play('fanfare', findRarity(achievement.rarity).fanfare);
			// A message shown is a message seen
			celebration.finish(current.id);
		}
	});

	// A short pause between two celebrations
	function rest() {
		resting = true;
		setTimeout(() => (resting = false), 700);
	}

	function look() {
		if (!toast) return;
		target = {
			achievement: toast.achievement,
			held: true,
			number: ACHIEVEMENTS.indexOf(toast.achievement) + 1,
			awardedAt: toast.awardedAt,
			reveal: true
		};
		toast = undefined;
	}
</script>

<AchievementInspect
	{target}
	onclose={() => {
		const id = target?.achievement.id;
		target = undefined;
		if (id) celebration.finish(id);
		rest();
	}}
/>

{#if toast}
	{@const rarity = findRarity(toast.achievement.rarity)}
	<div
		role="status"
		class="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-lg border-4 bg-background p-3 shadow-lg {rarity.frame}"
	>
		<div>
			<p class="font-bold">You earned an achievement!</p>
			<p>
				{toast.achievement.title}
				<span class="text-sm font-semibold {rarity.text}">{rarity.label}</span>
			</p>
		</div>
		<button
			type="button"
			onclick={look}
			class="rounded border border-muted-foreground/50 px-3 py-1 font-semibold hover:border-primary"
		>
			Look
		</button>
		<button
			type="button"
			onclick={() => {
				toast = undefined;
				rest();
			}}
			class="rounded border border-muted-foreground/50 px-3 py-1 font-semibold hover:border-primary"
		>
			Dismiss
		</button>
	</div>
{/if}
