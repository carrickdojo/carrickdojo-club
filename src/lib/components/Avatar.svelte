<script lang="ts">
	// Draws an avatar as an SVG picture, from the parts in `avatar`. The picture sits on a 100 by
	// 100 grid, so it can be any size: give it a Tailwind size such as `size-28`. The drawing is
	// our own. The dark parts (eyes, mouth) use one dark colour that reads on every body colour.
	import { resolve } from '$app/paths';
	import { COLOURS, cleanAvatar, type AvatarConfig } from '#lib/avatar.ts';
	import { avatarFile } from '#lib/avatars.ts';
	import { motion } from '#lib/motion.svelte.ts';

	let { avatar, class: className = 'size-12' }: { avatar: AvatarConfig; class?: string } = $props();

	// Make sure every part is a known one, then look up the body colour
	let a = $derived(cleanAvatar(avatar));
	let fill = $derived(COLOURS.find((c) => c.id === a.colour)?.hex ?? '#fb923c');
	const ink = '#1c1917';

	// A member's own pixel art avatar is a small picture the site draws as a PNG. If it can't be
	// loaded (it was deleted, say), the classic avatar is shown instead.
	let broken = $state(false);
	let pixel = $derived(a.pixelId && !broken ? a.pixelId : undefined);
	// An animated avatar shows its moving GIF only when the member's motion settings (and the
	// browser's) allow it, and shows the still picture otherwise. Until the settings are known it
	// shows the still picture.
	let moving = $derived(Boolean(a.animated) && motion.loaded && motion.allowed('avatars'));
</script>

{#if pixel}
	<!-- Sharp pixels, not blurred, at any size. A square, like the classic avatar's space. -->
	<img
		src={resolve('/(member)/avatars/[file]', { file: avatarFile(pixel, moving) })}
		alt="Pixel art avatar"
		class="{className} object-contain [image-rendering:pixelated]"
		onerror={() => (broken = true)}
	/>
{:else}
	<svg
		viewBox="0 -6 100 106"
		class={className}
		role="img"
		aria-label="Avatar: {a.colour} {a.body}"
		xmlns="http://www.w3.org/2000/svg"
	>
		<!-- Body -->
		<g {fill} stroke={ink} stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
			{#if a.body === 'robot'}
				<path d="M50 24V12" fill="none" />
				<circle cx="50" cy="10" r="4" />
				<rect x="10" y="44" width="8" height="18" rx="3" />
				<rect x="82" y="44" width="8" height="18" rx="3" />
				<rect x="18" y="24" width="64" height="62" rx="12" />
			{:else if a.body === 'blob'}
				<path d="M50 18C76 18 88 40 85 60C82 80 64 88 50 88C34 88 15 80 14 60C13 40 24 18 50 18Z" />
			{:else if a.body === 'cat'}
				<path d="M18 40L20 10L42 24Z" />
				<path d="M82 40L80 10L58 24Z" />
				<ellipse cx="50" cy="58" rx="36" ry="30" />
			{:else if a.body === 'ghost'}
				<path d="M20 88V50C20 30 33 16 50 16C67 16 80 30 80 50V88L70 78L60 88L50 78L40 88L30 78Z" />
			{:else if a.body === 'alien'}
				<ellipse cx="50" cy="52" rx="30" ry="38" />
				<path d="M36 18L30 6" fill="none" />
				<circle cx="29" cy="5" r="3.5" />
				<path d="M64 18L70 6" fill="none" />
				<circle cx="71" cy="5" r="3.5" />
			{:else}
				<path d="M20 36L18 12L38 24Z" />
				<path d="M80 36L82 12L62 24Z" />
				<path d="M50 20C74 20 86 38 84 62C82 82 66 90 50 90C34 90 18 82 16 62C14 38 26 20 50 20Z" />
				<path d="M40 76Q50 84 60 76" fill="none" />
			{/if}
		</g>

		<!-- Face -->
		<g fill={ink} stroke={ink} stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
			{#if a.face === 'happy'}
				<circle cx="38" cy="48" r="4" stroke="none" />
				<circle cx="62" cy="48" r="4" stroke="none" />
				<path d="M38 62Q50 74 62 62" fill="none" />
			{:else if a.face === 'cool'}
				<rect x="28" y="42" width="18" height="12" rx="4" />
				<rect x="54" y="42" width="18" height="12" rx="4" />
				<path d="M46 47H54" fill="none" />
				<path d="M40 64Q50 70 60 64" fill="none" />
			{:else if a.face === 'wink'}
				<circle cx="38" cy="48" r="4" stroke="none" />
				<path d="M55 48Q62 42 69 48" fill="none" />
				<path d="M38 62Q50 74 62 62" fill="none" />
			{:else if a.face === 'surprised'}
				<circle cx="38" cy="46" r="5" fill="#fff" />
				<circle cx="62" cy="46" r="5" fill="#fff" />
				<circle cx="38" cy="46" r="2" stroke="none" />
				<circle cx="62" cy="46" r="2" stroke="none" />
				<ellipse cx="50" cy="68" rx="5" ry="7" />
			{:else if a.face === 'sleepy'}
				<path d="M32 48Q38 54 44 48" fill="none" />
				<path d="M56 48Q62 54 68 48" fill="none" />
				<path d="M43 66H57" fill="none" />
			{:else}
				<circle cx="38" cy="48" r="4" stroke="none" />
				<circle cx="62" cy="48" r="4" stroke="none" />
				<path d="M36 62Q50 74 64 62" fill="none" />
				<path d="M50 68V76" stroke="#f472b6" stroke-width="7" />
			{/if}
		</g>

		<!-- Hat -->
		<g stroke={ink} stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
			{#if a.hat === 'cap'}
				<path d="M26 28C26 12 74 12 74 28Z" fill="#2563eb" />
				<path d="M60 28H90" fill="none" />
			{:else if a.hat === 'party'}
				<path d="M36 26L50 -2L64 26Z" fill="#ec4899" />
				<circle cx="50" cy="-2" r="4" fill="#facc15" />
			{:else if a.hat === 'crown'}
				<path d="M28 28L26 8L40 18L50 4L60 18L74 8L72 28Z" fill="#eab308" />
			{:else if a.hat === 'wizard'}
				<path d="M34 26L52 -4L66 26Z" fill="#7c3aed" />
				<path d="M22 28H78" fill="none" />
			{:else if a.hat === 'beanie'}
				<path d="M26 28C26 10 74 10 74 28Z" fill="#dc2626" />
				<path d="M24 28H76" fill="none" />
				<circle cx="50" cy="12" r="5" fill="#fff" />
			{/if}
		</g>
	</svg>
{/if}
